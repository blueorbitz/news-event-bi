<?php
/**
 * EconomicDataScraper class
 * Handles web scraping of Core PPI and Core CPI data from investing.com
 * Implements HTML parsing using DOMDocument and data extraction logic
 */

require_once __DIR__ . '/../models/EconomicData.php';

class EconomicDataScraper {
    private $userAgent;
    private $timeout;
    private $retryAttempts;
    private $retryDelay;
    
    // URLs for economic data
    const CORE_PPI_URL = 'https://www.investing.com/economic-calendar/core-ppi-735';
    const CORE_CPI_URL = 'https://www.investing.com/economic-calendar/core-cpi-736';
    
    // Data type constants
    const TYPE_CORE_PPI = 'Core PPI';
    const TYPE_CORE_CPI = 'Core CPI';
    
    /**
     * Constructor
     */
    public function __construct($config = []) {
        $this->userAgent = $config['user_agent'] ?? 'EconomicDataBot/1.0';
        $this->timeout = $config['timeout'] ?? 30;
        $this->retryAttempts = $config['retry_attempts'] ?? 3;
        $this->retryDelay = $config['retry_delay'] ?? 1000; // milliseconds
    }
    
    /**
     * Scrape Core PPI data from investing.com
     * Returns array of EconomicData objects
     */
    public function scrapeCoreData($url, $dataType) {
        try {
            $html = $this->fetchHtmlWithRetry($url);
            if (!$html) {
                throw new Exception("Failed to fetch HTML from: $url");
            }
            
            $tableData = $this->parseHtmlTable($html);
            $economicDataArray = [];
            
            foreach ($tableData as $rowData) {
                try {
                    $economicData = $this->extractDataFromRow($rowData, $dataType);
                    if ($economicData && $economicData->validate()) {
                        $economicDataArray[] = $economicData;
                    } else {
                        error_log("Invalid data extracted for $dataType: " . json_encode($rowData));
                    }
                } catch (Exception $e) {
                    error_log("Error processing row data for $dataType: " . $e->getMessage());
                    continue; // Skip this row and continue with others
                }
            }
            
            return $economicDataArray;
            
        } catch (Exception $e) {
            error_log("Error scraping $dataType data: " . $e->getMessage());
            throw $e;
        }
    }
    
    /**
     * Scrape Core PPI data specifically
     */
    public function scrapeCorePPI() {
        return $this->scrapeCoreData(self::CORE_PPI_URL, self::TYPE_CORE_PPI);
    }
    
    /**
     * Scrape Core CPI data specifically
     */
    public function scrapeCoreCPI() {
        return $this->scrapeCoreData(self::CORE_CPI_URL, self::TYPE_CORE_CPI);
    }
    
    /**
     * Fetch HTML content with retry logic
     */
    private function fetchHtmlWithRetry($url) {
        $attempt = 0;
        $lastError = null;
        
        while ($attempt < $this->retryAttempts) {
            try {
                $html = $this->fetchHtml($url);
                if ($html) {
                    return $html;
                }
            } catch (Exception $e) {
                $lastError = $e;
                error_log("Attempt " . ($attempt + 1) . " failed for $url: " . $e->getMessage());
            }
            
            $attempt++;
            if ($attempt < $this->retryAttempts) {
                // Wait before retry (convert milliseconds to microseconds)
                usleep($this->retryDelay * 1000);
            }
        }
        
        throw new Exception("Failed to fetch HTML after {$this->retryAttempts} attempts. Last error: " . 
                          ($lastError ? $lastError->getMessage() : 'Unknown error'));
    }
    
    /**
     * Fetch HTML content from URL
     */
    private function fetchHtml($url) {
        // Initialize cURL
        $ch = curl_init();
        
        // Set cURL options
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => $this->timeout,
            CURLOPT_USERAGENT => $this->userAgent,
            CURLOPT_SSL_VERIFYPEER => false, // For development - should be true in production
            CURLOPT_ENCODING => '', // Enable automatic decompression of gzip/deflate
            CURLOPT_HTTPHEADER => [
                'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language: en-US,en;q=0.5',
                'Accept-Encoding: gzip, deflate',
                'Connection: keep-alive',
                'Upgrade-Insecure-Requests: 1',
            ]
        ]);
        
        $html = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($error) {
            throw new Exception("cURL error: $error");
        }
        
        if ($httpCode !== 200) {
            throw new Exception("HTTP error: $httpCode");
        }
        
        if (!$html) {
            throw new Exception("Empty response received");
        }
        
        return $html;
    }   
 
    /**
     * Parse HTML table to extract economic data
     * Uses DOMDocument to parse HTML and extract table rows
     * Specifically targets investing.com economic calendar table structure
     */
    private function parseHtmlTable($html) {
        try {
            // Create DOMDocument and suppress warnings for malformed HTML
            $dom = new DOMDocument();
            libxml_use_internal_errors(true);
            $dom->loadHTML($html);
            libxml_clear_errors();
            
            $xpath = new DOMXPath($dom);
            $tableData = [];
            
            // Look for the specific investing.com economic calendar table
            $tableSelectors = [
                "//table[@id='eventHistoryTable735']", // Core PPI specific
                "//table[@id='eventHistoryTable736']", // Core CPI specific
                "//table[contains(@class, 'genTbl') and contains(@class, 'openTbl') and contains(@class, 'ecHistoryTbl')]",
                "//div[@id='eventTabDiv_history_0']//table",
                "//table[contains(@class, 'genTbl')]"
            ];
            
            $table = null;
            foreach ($tableSelectors as $selector) {
                $tables = $xpath->query($selector);
                if ($tables->length > 0) {
                    $table = $tables->item(0);
                    break;
                }
            }
            
            if (!$table) {
                throw new Exception("Could not find economic data table in HTML");
            }
            
            // Extract data rows from tbody (skip header in thead)
            $dataRows = [];
            $tbody = $xpath->query(".//tbody", $table);
            
            if ($tbody->length > 0) {
                $rows = $xpath->query(".//tr", $tbody->item(0));
            } else {
                // Fallback: get all rows and skip header
                $rows = $xpath->query(".//tr", $table);
            }
            
            foreach ($rows as $row) {
                // Skip header rows
                if ($xpath->query(".//th", $row)->length > 0) {
                    continue;
                }
                
                $cells = $xpath->query(".//td", $row);
                if ($cells->length < 5) continue; // Need at least 5 columns
                
                $rowData = $this->extractRowData($cells, $xpath);
                if ($rowData && $this->isValidDataRow($rowData)) {
                    $dataRows[] = $rowData;
                }
            }
            
            return $dataRows;
            
        } catch (Exception $e) {
            error_log("Error parsing HTML table: " . $e->getMessage());
            throw new Exception("Failed to parse HTML table: " . $e->getMessage());
        }
    }
    
    /**
     * Extract data from table row cells
     * Handles the specific investing.com table structure
     */
    private function extractRowData($cells, $xpath) {
        if ($cells->length < 5) {
            return null;
        }
        
        $rowData = [];
        
        // Column 0: Release Date (e.g., "Sep 10, 2025  (Aug)")
        $dateCell = $cells->item(0);
        $dateText = trim($dateCell->textContent);
        $rowData['ReleaseDate'] = $this->extractDateFromCell($dateText);
        
        // Column 1: Time (e.g., "08:30")
        $timeCell = $cells->item(1);
        $rowData['Time'] = trim($timeCell->textContent);
        
        // Column 2: Actual value (may contain spans with different colors)
        $actualCell = $cells->item(2);
        $rowData['Actual'] = $this->extractValueFromCell($actualCell, $xpath);
        
        // Column 3: Forecast value
        $forecastCell = $cells->item(3);
        $rowData['Forecast'] = $this->extractValueFromCell($forecastCell, $xpath);
        
        // Column 4: Previous value (may contain spans with different colors)
        $previousCell = $cells->item(4);
        $rowData['Previous'] = $this->extractValueFromCell($previousCell, $xpath);
        
        return $rowData;
    }
    
    /**
     * Extract date from the date cell text
     * Handles format like "Sep 10, 2025  (Aug)"
     */
    private function extractDateFromCell($dateText) {
        // Remove the month in parentheses and extra spaces
        $dateText = preg_replace('/\s*\([^)]+\)\s*/', '', $dateText);
        $dateText = trim($dateText);
        
        // Try to parse the date
        return $this->parseDate($dateText);
    }
    
    /**
     * Extract numeric value from table cell
     * Handles spans with different colors and formatting
     */
    private function extractValueFromCell($cell, $xpath) {
        // First try to get text from span elements (which contain the actual values)
        $spans = $xpath->query(".//span", $cell);
        if ($spans->length > 0) {
            $spanText = trim($spans->item(0)->textContent);
            if (!empty($spanText) && $spanText !== '&nbsp;') {
                return $this->cleanNumericValue($spanText);
            }
        }
        
        // Fallback to cell text content
        $cellText = trim($cell->textContent);
        if (!empty($cellText) && $cellText !== '&nbsp;') {
            return $this->cleanNumericValue($cellText);
        }
        
        return null;
    }
    
    /**
     * Clean numeric value from cell text
     * Removes % signs and other formatting
     */
    private function cleanNumericValue($value) {
        if (empty($value) || $value === '-' || $value === '&nbsp;' || strtolower($value) === 'n/a') {
            return null;
        }
        
        // Remove % sign and other non-numeric characters except decimal point and minus
        $cleanValue = preg_replace('/[^\d.-]/', '', $value);
        
        // Validate and convert to float
        if (is_numeric($cleanValue)) {
            return (float)$cleanValue;
        }
        
        return null;
    }
    
    /**
     * Check if row data is valid for processing
     */
    private function isValidDataRow($rowData) {
        // Must have a valid date
        if (empty($rowData['ReleaseDate'])) {
            return false;
        }
        
        // Must have at least one numeric value
        $numericFields = ['Actual', 'Forecast', 'Previous'];
        foreach ($numericFields as $field) {
            if (isset($rowData[$field]) && $rowData[$field] !== null) {
                return true;
            }
        }
        
        return false;
    }
    

    
    /**
     * Extract economic data from a table row
     */
    private function extractDataFromRow($rowData, $dataType) {
        try {
            // Extract and clean the data
            $extractedData = [
                'Type' => $dataType,
                'ReleaseDate' => isset($rowData['ReleaseDate']) ? $rowData['ReleaseDate'] : null,
                'Time' => isset($rowData['Time']) ? $this->parseTime($rowData['Time']) : null,
                'Actual' => isset($rowData['Actual']) ? $rowData['Actual'] : null,
                'Forecast' => isset($rowData['Forecast']) ? $rowData['Forecast'] : null,
                'Previous' => isset($rowData['Previous']) ? $rowData['Previous'] : null
            ];
            
            // Create EconomicData object
            $economicData = EconomicData::fromScrapedData($extractedData, $dataType);
            
            return $economicData;
            
        } catch (Exception $e) {
            error_log("Error extracting data from row: " . $e->getMessage());
            throw $e;
        }
    }
    

    
    /**
     * Parse date string to YYYY-MM-DD format
     * Handles investing.com date formats like "Sep 10, 2025", "Aug 14, 2025", etc.
     */
    private function parseDate($dateStr) {
        if (empty($dateStr) || $dateStr === '-') {
            return null;
        }
        
        // Common date formats to try (investing.com uses "Mon DD, YYYY" format)
        $formats = [
            'M j, Y',          // Sep 10, 2025
            'M d, Y',          // Sep 10, 2025 (with leading zero)
            'F j, Y',          // September 10, 2025
            'F d, Y',          // September 10, 2025 (with leading zero)
            'Y-m-d',           // 2024-01-15
            'm/d/Y',           // 01/15/2024
            'd/m/Y',           // 15/01/2024
            'd-m-Y',           // 15-01-2024
            'Y/m/d',           // 2024/01/15
        ];
        
        foreach ($formats as $format) {
            $date = DateTime::createFromFormat($format, $dateStr);
            if ($date && $date->format($format) === $dateStr) {
                return $date->format('Y-m-d');
            }
        }
        
        // Try strtotime as fallback (handles many formats automatically)
        $timestamp = strtotime($dateStr);
        if ($timestamp !== false) {
            return date('Y-m-d', $timestamp);
        }
        
        return null;
    }
    

    
    /**
     * Parse time string to HH:MM:SS format
     */
    private function parseTime($timeStr) {
        if (empty($timeStr) || $timeStr === '-') {
            return null;
        }
        
        // Remove common suffixes and clean
        $timeStr = preg_replace('/\s*(GMT|UTC|EST|PST|EDT|PDT)\s*$/i', '', $timeStr);
        $timeStr = trim($timeStr);
        
        // Try to parse time
        if (preg_match('/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i', $timeStr, $matches)) {
            $hour = (int)$matches[1];
            $minute = (int)$matches[2];
            $second = isset($matches[3]) ? (int)$matches[3] : 0;
            $ampm = isset($matches[4]) ? strtoupper($matches[4]) : null;
            
            // Convert 12-hour to 24-hour format
            if ($ampm) {
                if ($ampm === 'PM' && $hour !== 12) {
                    $hour += 12;
                } elseif ($ampm === 'AM' && $hour === 12) {
                    $hour = 0;
                }
            }
            
            // Validate time components
            if ($hour >= 0 && $hour <= 23 && $minute >= 0 && $minute <= 59 && $second >= 0 && $second <= 59) {
                return sprintf('%02d:%02d:%02d', $hour, $minute, $second);
            }
        }
        
        return null;
    }
    

    
    /**
     * Validate scraped data before processing
     */
    private function validateData($data) {
        // Check if we have minimum required fields
        $requiredFields = ['Type', 'ReleaseDate'];
        
        foreach ($requiredFields as $field) {
            if (!isset($data[$field]) || empty($data[$field])) {
                return false;
            }
        }
        
        // Check if at least one numeric field has data
        $numericFields = ['Actual', 'Forecast', 'Previous'];
        $hasNumericData = false;
        
        foreach ($numericFields as $field) {
            if (isset($data[$field]) && $data[$field] !== null) {
                $hasNumericData = true;
                break;
            }
        }
        
        return $hasNumericData;
    }
    
    /**
     * Get scraper statistics
     */
    public function getStats() {
        return [
            'user_agent' => $this->userAgent,
            'timeout' => $this->timeout,
            'retry_attempts' => $this->retryAttempts,
            'retry_delay' => $this->retryDelay
        ];
    }
}
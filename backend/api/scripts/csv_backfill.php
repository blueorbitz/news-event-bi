<?php
/**
 * CSV Backfill Script
 * Imports historical economic data from CSV files into the database
 * Supports both Core PPI and Core CPI data with flexible CSV format handling
 */

// Set error reporting for CLI
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include required files
require_once __DIR__ . '/../services/EconomicDataStorageService.php';
require_once __DIR__ . '/../models/EconomicData.php';
require_once __DIR__ . '/../models/DataValidator.php';

/**
 * CSV Backfill Handler
 */
class CSVBackfillHandler {
    
    private $storageService;
    private $verbose;
    private $dryRun;
    private $batchSize;
    
    /**
     * Constructor
     */
    public function __construct($duplicateStrategy = 'update', $strict = true, $verbose = false, $dryRun = false, $batchSize = 100) {
        $this->storageService = new EconomicDataStorageService($duplicateStrategy, $strict);
        $this->verbose = $verbose;
        $this->dryRun = $dryRun;
        $this->batchSize = $batchSize;
    }
    
    /**
     * Import CSV file
     */
    public function importCSV($filePath, $dataType, $csvConfig = []) {
        $this->log("Starting CSV import for $dataType from: $filePath");
        
        if (!file_exists($filePath)) {
            throw new Exception("CSV file not found: $filePath");
        }
        
        if (!is_readable($filePath)) {
            throw new Exception("CSV file is not readable: $filePath");
        }
        
        // Default CSV configuration
        $config = array_merge([
            'delimiter' => ',',
            'enclosure' => '"',
            'escape' => '\\',
            'skip_header' => true,
            'encoding' => 'UTF-8'
        ], $csvConfig);
        
        $this->log("CSV Configuration: " . json_encode($config));
        
        // Read and process CSV
        $handle = fopen($filePath, 'r');
        if (!$handle) {
            throw new Exception("Failed to open CSV file: $filePath");
        }
        
        $results = [
            'file' => $filePath,
            'data_type' => $dataType,
            'total_rows' => 0,
            'processed_rows' => 0,
            'created_count' => 0,
            'updated_count' => 0,
            'skipped_count' => 0,
            'error_count' => 0,
            'validation_errors' => 0,
            'errors' => [],
            'sample_records' => []
        ];
        
        $rowNumber = 0;
        $batch = [];
        $headers = null;
        
        try {
            while (($row = fgetcsv($handle, 0, $config['delimiter'], $config['enclosure'], $config['escape'])) !== false) {
                $rowNumber++;
                $results['total_rows']++;
                
                // Skip empty rows
                if (empty(array_filter($row))) {
                    continue;
                }
                
                // Handle header row
                if ($config['skip_header'] && $rowNumber === 1) {
                    $headers = $this->normalizeHeaders($row);
                    $this->log("CSV Headers detected: " . implode(', ', $headers));
                    continue;
                }
                
                try {
                    // Convert row to economic data
                    $economicData = $this->convertRowToEconomicData($row, $headers, $dataType, $rowNumber);
                    
                    if ($economicData) {
                        $batch[] = $economicData;
                        $results['processed_rows']++;
                        
                        // Store sample records for reporting
                        if (count($results['sample_records']) < 5) {
                            $results['sample_records'][] = [
                                'row' => $rowNumber,
                                'release_date' => $economicData->releaseDate,
                                'actual' => $economicData->actual,
                                'forecast' => $economicData->forecast,
                                'previous' => $economicData->previous
                            ];
                        }
                        
                        // Process batch when it reaches batch size
                        if (count($batch) >= $this->batchSize) {
                            $batchResults = $this->processBatch($batch, $dataType);
                            $this->mergeBatchResults($results, $batchResults);
                            $batch = [];
                            
                            $this->log("Processed batch. Total processed: {$results['processed_rows']}");
                        }
                    }
                    
                } catch (Exception $e) {
                    $results['error_count']++;
                    $results['errors'][$rowNumber] = "Row processing error: " . $e->getMessage();
                    $this->log("Error processing row $rowNumber: " . $e->getMessage());
                }
            }
            
            // Process remaining batch
            if (!empty($batch)) {
                $batchResults = $this->processBatch($batch, $dataType);
                $this->mergeBatchResults($results, $batchResults);
            }
            
        } finally {
            fclose($handle);
        }
        
        $this->log("CSV import completed. Processed: {$results['processed_rows']}, Errors: {$results['error_count']}");
        
        return $results;
    }
    
    /**
     * Normalize CSV headers
     */
    private function normalizeHeaders($headers) {
        $normalized = [];
        foreach ($headers as $header) {
            $normalized[] = trim(strtolower(str_replace([' ', '-', '_'], '', $header)));
        }
        return $normalized;
    }
    
    /**
     * Convert CSV row to EconomicData object
     */
    private function convertRowToEconomicData($row, $headers, $dataType, $rowNumber) {
        // Map common CSV column variations to our data structure
        $fieldMappings = [
            'date' => ['date', 'releasedate', 'release', 'datetime', 'timestamp'],
            'time' => ['time', 'releasetime', 'hour'],
            'actual' => ['actual', 'value', 'result', 'outcome', 'actualvalue'],
            'forecast' => ['forecast', 'expected', 'estimate', 'prediction'],
            'previous' => ['previous', 'prior', 'last', 'prev']
        ];
        
        $data = [
            'type' => $dataType,
            'release_date' => null,
            'time' => null,
            'actual' => null,
            'forecast' => null,
            'previous' => null
        ];
        
        // If no headers, assume standard order: date, time, actual, forecast, previous
        if (!$headers) {
            $headers = ['date', 'time', 'actual', 'forecast', 'previous'];
        }
        
        // Map CSV columns to data fields
        foreach ($headers as $index => $header) {
            if (!isset($row[$index])) {
                continue;
            }
            
            $value = trim($row[$index]);
            if ($value === '' || $value === 'N/A' || $value === '-') {
                $value = null;
            }
            
            // Find matching field
            foreach ($fieldMappings as $field => $variations) {
                if (in_array($header, $variations)) {
                    switch ($field) {
                        case 'date':
                            $data['release_date'] = $this->parseDate($value);
                            break;
                        case 'time':
                            $data['time'] = $this->parseTime($value);
                            break;
                        case 'actual':
                        case 'forecast':
                        case 'previous':
                            $data[$field] = $this->parseNumeric($value);
                            break;
                    }
                    break;
                }
            }
        }
        
        // If no date mapping found, try first column as date
        if (!$data['release_date'] && isset($row[0])) {
            $data['release_date'] = $this->parseDate(trim($row[0]));
        }
        
        // Create EconomicData object
        try {
            $economicData = new EconomicData($data);
            
            // Basic validation
            if (!$economicData->releaseDate) {
                throw new Exception("No valid release date found in row");
            }
            
            return $economicData;
            
        } catch (Exception $e) {
            throw new Exception("Failed to create EconomicData object: " . $e->getMessage());
        }
    }
    
    /**
     * Parse date from various formats
     */
    private function parseDate($value) {
        if (!$value) return null;
        
        // Remove quotes and clean up the value
        $value = trim($value, '"\'');
        
        // Handle format like "Aug 14, 2025 (Jul)" - remove the parenthetical part
        if (preg_match('/^(.+?)\s*\([^)]+\)$/', $value, $matches)) {
            $value = trim($matches[1]);
        }
        
        // Use DataValidator for consistent date parsing
        return DataValidator::sanitizeDate($value);
    }
    
    /**
     * Parse time from various formats
     */
    private function parseTime($value) {
        if (!$value) return null;
        
        // Use DataValidator for consistent time parsing
        return DataValidator::sanitizeTime($value);
    }
    
    /**
     * Parse numeric value
     */
    private function parseNumeric($value) {
        if (!$value) return null;
        
        // Use DataValidator for consistent numeric parsing
        return DataValidator::sanitizeNumeric($value);
    }
    
    /**
     * Process batch of economic data
     */
    private function processBatch($batch, $dataType) {
        if ($this->dryRun) {
            return [
                'total_processed' => count($batch),
                'created_count' => count($batch),
                'updated_count' => 0,
                'skipped_count' => 0,
                'error_count' => 0,
                'errors' => []
            ];
        }
        
        // Process each record individually using the public storeSingleRecord method
        $batchResults = [
            'total_processed' => 0,
            'created_count' => 0,
            'updated_count' => 0,
            'skipped_count' => 0,
            'error_count' => 0,
            'errors' => []
        ];
        
        foreach ($batch as $index => $economicData) {
            try {
                $result = $this->storageService->storeSingleRecord($economicData, $dataType);
                
                $batchResults['total_processed']++;
                $batchResults['created_count'] += $result['created_count'];
                $batchResults['updated_count'] += $result['updated_count'];
                $batchResults['skipped_count'] += $result['skipped_count'];
                $batchResults['error_count'] += $result['error_count'];
                
                if (!empty($result['errors'])) {
                    $batchResults['errors'] = array_merge($batchResults['errors'], $result['errors']);
                }
                
            } catch (Exception $e) {
                $batchResults['error_count']++;
                $batchResults['errors'][$index] = "Storage error: " . $e->getMessage();
            }
        }
        
        return $batchResults;
    }
    

    
    /**
     * Merge batch results into main results
     */
    private function mergeBatchResults(&$mainResults, $batchResults) {
        $mainResults['created_count'] += $batchResults['created_count'];
        $mainResults['updated_count'] += $batchResults['updated_count'];
        $mainResults['skipped_count'] += $batchResults['skipped_count'];
        $mainResults['error_count'] += $batchResults['error_count'];
        
        if (!empty($batchResults['errors'])) {
            $mainResults['errors'] = array_merge($mainResults['errors'], $batchResults['errors']);
        }
    }
    
    /**
     * Log message
     */
    private function log($message) {
        if ($this->verbose) {
            echo "[" . date('Y-m-d H:i:s') . "] $message\n";
        }
    }
    
    /**
     * Import multiple CSV files
     */
    public function importMultipleCSVs($files) {
        $allResults = [
            'files' => [],
            'total_files' => count($files),
            'successful_files' => 0,
            'failed_files' => 0,
            'overall_totals' => [
                'total_rows' => 0,
                'processed_rows' => 0,
                'created_count' => 0,
                'updated_count' => 0,
                'skipped_count' => 0,
                'error_count' => 0
            ]
        ];
        
        foreach ($files as $fileConfig) {
            $filePath = $fileConfig['path'];
            $dataType = $fileConfig['type'];
            $csvConfig = $fileConfig['config'] ?? [];
            
            try {
                $this->log("Processing file: $filePath ($dataType)");
                $result = $this->importCSV($filePath, $dataType, $csvConfig);
                
                $allResults['files'][$filePath] = $result;
                $allResults['successful_files']++;
                
                // Add to overall totals
                foreach ($allResults['overall_totals'] as $key => $value) {
                    if (isset($result[$key])) {
                        $allResults['overall_totals'][$key] += $result[$key];
                    }
                }
                
            } catch (Exception $e) {
                $this->log("Failed to process file $filePath: " . $e->getMessage());
                $allResults['files'][$filePath] = [
                    'error' => $e->getMessage(),
                    'data_type' => $dataType
                ];
                $allResults['failed_files']++;
            }
        }
        
        return $allResults;
    }
}

/**
 * Display usage information
 */
function displayUsage() {
    echo "Usage: php csv_backfill.php [options]\n\n";
    echo "Options:\n";
    echo "  --file=PATH          Path to CSV file\n";
    echo "  --type=TYPE          Data type (ppi, cpi) [required]\n";
    echo "  --duplicate=STRATEGY Duplicate handling (skip, update, error) [default: update]\n";
    echo "  --delimiter=CHAR     CSV delimiter [default: ,]\n";
    echo "  --no-header          CSV has no header row\n";
    echo "  --encoding=ENC       File encoding [default: UTF-8]\n";
    echo "  --batch-size=SIZE    Batch processing size [default: 100]\n";
    echo "  --dry-run            Preview import without saving to database\n";
    echo "  --verbose            Enable verbose output\n";
    echo "  --strict             Use strict validation [default: enabled]\n";
    echo "  --no-strict          Disable strict validation\n";
    echo "  --help               Display this help message\n\n";
    echo "Examples:\n";
    echo "  php csv_backfill.php --file=data/core_ppi.csv --type=ppi\n";
    echo "  php csv_backfill.php --file=data/core_cpi.csv --type=cpi --duplicate=skip\n";
    echo "  php csv_backfill.php --file=data/historical.csv --type=ppi --delimiter=; --no-header\n";
    echo "  php csv_backfill.php --file=data/test.csv --type=cpi --dry-run --verbose\n\n";
    echo "CSV Format:\n";
    echo "  Expected columns (flexible order, case-insensitive):\n";
    echo "  - Date/Release Date (required)\n";
    echo "  - Time (optional)\n";
    echo "  - Actual/Value (optional)\n";
    echo "  - Forecast/Expected (optional)\n";
    echo "  - Previous/Prior (optional)\n\n";
}

/**
 * Parse command line arguments
 */
function parseArguments($argv) {
    $options = [
        'file' => null,
        'type' => null,
        'duplicate' => 'update',
        'delimiter' => ',',
        'header' => true,
        'encoding' => 'UTF-8',
        'batch_size' => 100,
        'dry_run' => false,
        'verbose' => false,
        'strict' => true,
        'help' => false
    ];
    
    for ($i = 1; $i < count($argv); $i++) {
        $arg = $argv[$i];
        
        if ($arg === '--help' || $arg === '-h') {
            $options['help'] = true;
        } elseif ($arg === '--verbose' || $arg === '-v') {
            $options['verbose'] = true;
        } elseif ($arg === '--dry-run') {
            $options['dry_run'] = true;
        } elseif ($arg === '--no-header') {
            $options['header'] = false;
        } elseif ($arg === '--strict') {
            $options['strict'] = true;
        } elseif ($arg === '--no-strict') {
            $options['strict'] = false;
        } elseif (strpos($arg, '--file=') === 0) {
            $options['file'] = substr($arg, 7);
        } elseif (strpos($arg, '--type=') === 0) {
            $options['type'] = substr($arg, 7);
        } elseif (strpos($arg, '--duplicate=') === 0) {
            $options['duplicate'] = substr($arg, 12);
        } elseif (strpos($arg, '--delimiter=') === 0) {
            $options['delimiter'] = substr($arg, 12);
        } elseif (strpos($arg, '--encoding=') === 0) {
            $options['encoding'] = substr($arg, 11);
        } elseif (strpos($arg, '--batch-size=') === 0) {
            $options['batch_size'] = (int)substr($arg, 13);
        } else {
            echo "Unknown option: $arg\n";
            return null;
        }
    }
    
    return $options;
}

/**
 * Validate options
 */
function validateOptions($options) {
    if (!$options['file']) {
        echo "Error: --file parameter is required\n";
        return false;
    }
    
    if (!$options['type']) {
        echo "Error: --type parameter is required\n";
        return false;
    }
    
    $validTypes = ['ppi', 'cpi'];
    if (!in_array(strtolower($options['type']), $validTypes)) {
        echo "Error: Invalid type '{$options['type']}'. Must be one of: " . implode(', ', $validTypes) . "\n";
        return false;
    }
    
    $validDuplicateStrategies = ['skip', 'update', 'error'];
    if (!in_array($options['duplicate'], $validDuplicateStrategies)) {
        echo "Error: Invalid duplicate strategy '{$options['duplicate']}'. Must be one of: " . implode(', ', $validDuplicateStrategies) . "\n";
        return false;
    }
    
    if ($options['batch_size'] < 1 || $options['batch_size'] > 1000) {
        echo "Error: Batch size must be between 1 and 1000\n";
        return false;
    }
    
    return true;
}

/**
 * Display results
 */
function displayResults($results, $verbose = false) {
    echo "\n=== CSV IMPORT RESULTS ===\n";
    echo "File: {$results['file']}\n";
    echo "Data Type: {$results['data_type']}\n";
    echo "Total Rows: {$results['total_rows']}\n";
    echo "Processed Rows: {$results['processed_rows']}\n";
    echo "Created: {$results['created_count']}\n";
    echo "Updated: {$results['updated_count']}\n";
    echo "Skipped: {$results['skipped_count']}\n";
    echo "Errors: {$results['error_count']}\n";
    
    if ($results['validation_errors'] > 0) {
        echo "Validation Errors: {$results['validation_errors']}\n";
    }
    
    if (!empty($results['sample_records'])) {
        echo "\nSample Records:\n";
        foreach ($results['sample_records'] as $sample) {
            echo "  Row {$sample['row']}: {$sample['release_date']} - Actual: {$sample['actual']}, Forecast: {$sample['forecast']}\n";
        }
    }
    
    if ($verbose && !empty($results['errors'])) {
        echo "\nDetailed Errors:\n";
        foreach ($results['errors'] as $row => $error) {
            echo "  Row $row: $error\n";
        }
    }
    
    echo "\n";
}

/**
 * Main execution function
 */
function main($argv) {
    echo "CSV Backfill Tool for Economic Data\n";
    echo "===================================\n\n";
    
    // Parse command line arguments
    $options = parseArguments($argv);
    if ($options === null) {
        displayUsage();
        exit(1);
    }
    
    // Display help if requested
    if ($options['help']) {
        displayUsage();
        exit(0);
    }
    
    // Validate options
    if (!validateOptions($options)) {
        displayUsage();
        exit(1);
    }
    
    // Convert type to full name
    $dataType = strtolower($options['type']) === 'ppi' ? 'Core PPI' : 'Core CPI';
    
    if ($options['verbose']) {
        echo "Configuration:\n";
        echo "  File: {$options['file']}\n";
        echo "  Data Type: $dataType\n";
        echo "  Duplicate Strategy: {$options['duplicate']}\n";
        echo "  Delimiter: '{$options['delimiter']}'\n";
        echo "  Has Header: " . ($options['header'] ? 'Yes' : 'No') . "\n";
        echo "  Batch Size: {$options['batch_size']}\n";
        echo "  Dry Run: " . ($options['dry_run'] ? 'Yes' : 'No') . "\n";
        echo "  Strict Validation: " . ($options['strict'] ? 'Yes' : 'No') . "\n\n";
    }
    
    try {
        // Initialize CSV handler
        $handler = new CSVBackfillHandler(
            $options['duplicate'],
            $options['strict'],
            $options['verbose'],
            $options['dry_run'],
            $options['batch_size']
        );
        
        // Prepare CSV configuration
        $csvConfig = [
            'delimiter' => $options['delimiter'],
            'skip_header' => $options['header'],
            'encoding' => $options['encoding']
        ];
        
        // Import CSV
        $results = $handler->importCSV($options['file'], $dataType, $csvConfig);
        
        // Display results
        displayResults($results, $options['verbose']);
        
        // Determine exit code
        if ($results['error_count'] > 0) {
            echo "Completed with errors. Check the output above for details.\n";
            exit(2);
        } else {
            echo "Import completed successfully!\n";
            exit(0);
        }
        
    } catch (Exception $e) {
        echo "Fatal Error: " . $e->getMessage() . "\n";
        if ($options['verbose']) {
            echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
        }
        exit(1);
    }
}

// Run the script if called directly
if (php_sapi_name() === 'cli') {
    main($argv);
} else {
    echo "This script must be run from the command line.\n";
    exit(1);
}
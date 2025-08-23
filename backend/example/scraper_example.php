<?php
/**
 * Example script showing how to use the EconomicDataScraper
 * Demonstrates scraping, validation, and data processing
 */

require_once __DIR__ . '/api/services/EconomicDataScraper.php';

echo "=== Economic Data Scraper Example ===\n\n";

try {
    // Create scraper instance with configuration
    $config = [
        'user_agent' => 'EconomicDataBot/1.0',
        'timeout' => 30,
        'retry_attempts' => 3,
        'retry_delay' => 1000 // 1 second between retries
    ];
    
    $scraper = new EconomicDataScraper($config);
    
    echo "Scraper Configuration:\n";
    print_r($scraper->getStats());
    echo "\n";
    
    // Scrape Core PPI data
    echo "Scraping Core PPI data...\n";
    $ppiData = $scraper->scrapeCorePPI();
    echo "Successfully scraped " . count($ppiData) . " Core PPI records\n\n";
    
    // Scrape Core CPI data
    echo "Scraping Core CPI data...\n";
    $cpiData = $scraper->scrapeCoreCPI();
    echo "Successfully scraped " . count($cpiData) . " Core CPI records\n\n";
    
    // Combine all data
    $allData = array_merge($ppiData, $cpiData);
    echo "Total records scraped: " . count($allData) . "\n\n";
    
    // Validate all data
    echo "Validating scraped data...\n";
    $validRecords = 0;
    $invalidRecords = 0;
    
    foreach ($allData as $record) {
        if ($record->validate()) {
            $validRecords++;
        } else {
            $invalidRecords++;
            echo "Invalid record: " . json_encode($record->getErrors()) . "\n";
        }
    }
    
    echo "Valid records: $validRecords\n";
    echo "Invalid records: $invalidRecords\n\n";
    
    // Show sample data
    echo "Sample records:\n";
    echo "================\n";
    
    $sampleCount = min(10, count($allData));
    for ($i = 0; $i < $sampleCount; $i++) {
        $record = $allData[$i];
        echo ($i + 1) . ". " . $record->__toString() . "\n";
        
        // Show data in array format
        $dataArray = $record->toArray();
        echo "   Array format: " . json_encode($dataArray) . "\n";
        
        // Show insert data format (for database)
        $insertData = $record->getInsertData();
        echo "   Insert data: " . json_encode($insertData) . "\n\n";
    }
    
    // Group data by type
    echo "Data summary by type:\n";
    echo "=====================\n";
    
    $dataByType = [];
    foreach ($allData as $record) {
        $type = $record->type;
        if (!isset($dataByType[$type])) {
            $dataByType[$type] = [];
        }
        $dataByType[$type][] = $record;
    }
    
    foreach ($dataByType as $type => $records) {
        echo "$type: " . count($records) . " records\n";
        
        // Find date range
        $dates = array_map(function($record) {
            return $record->releaseDate;
        }, $records);
        
        $dates = array_filter($dates); // Remove null dates
        if (!empty($dates)) {
            sort($dates);
            $earliestDate = reset($dates);
            $latestDate = end($dates);
            echo "  Date range: $earliestDate to $latestDate\n";
        }
        
        // Count records with actual values
        $withActual = array_filter($records, function($record) {
            return $record->actual !== null;
        });
        echo "  Records with actual values: " . count($withActual) . "\n";
        
        echo "\n";
    }
    
    echo "=== Example completed successfully! ===\n";
    
} catch (Exception $e) {
    echo "Error during example execution: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
<?php
/**
 * Storage Integration Example
 * Demonstrates how to use the EconomicDataStorageService with scraped data
 * This example shows the complete workflow from scraping to storage
 */

// Set error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include required files
require_once __DIR__ . '/../services/EconomicDataStorageService.php';
require_once __DIR__ . '/../services/EconomicDataScraper.php';
require_once __DIR__ . '/../models/EconomicData.php';

/**
 * Example 1: Basic storage with default settings
 */
function example1_basicStorage() {
    echo "\n=== Example 1: Basic Storage ===\n";
    
    try {
        // Initialize storage service with default settings (update duplicates, strict validation)
        $storageService = new EconomicDataStorageService();
        
        // Create some sample data (simulating scraped data)
        $sampleData = [
            new EconomicData([
                'type' => 'Core PPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => 2.5,
                'forecast' => 2.3,
                'previous' => 2.1
            ]),
            new EconomicData([
                'type' => 'Core PPI',
                'release_date' => '2024-01-16',
                'time' => '08:30:00',
                'actual' => 2.7,
                'forecast' => 2.5,
                'previous' => 2.5
            ])
        ];
        
        // Store the sample data
        echo "Storing sample Core PPI data...\n";
        $result = $storageService->storeCorePPIData($sampleData);
        
        // Display results
        echo "Results:\n";
        echo "  Total Processed: {$result['total_processed']}\n";
        echo "  Created: {$result['created_count']}\n";
        echo "  Updated: {$result['updated_count']}\n";
        echo "  Skipped: {$result['skipped_count']}\n";
        echo "  Errors: {$result['error_count']}\n";
        
        if (!empty($result['errors'])) {
            echo "  Error Details: " . json_encode($result['errors']) . "\n";
        }
        
    } catch (Exception $e) {
        echo "Error in Example 1: " . $e->getMessage() . "\n";
    }
}

/**
 * Example 2: Storage with different duplicate handling strategies
 */
function example2_duplicateHandling() {
    echo "\n=== Example 2: Duplicate Handling Strategies ===\n";
    
    // Sample data with potential duplicate
    $originalData = new EconomicData([
        'type' => 'Core CPI',
        'release_date' => '2024-02-01',
        'time' => '08:30:00',
        'actual' => 3.0,
        'forecast' => 2.8,
        'previous' => 2.9
    ]);
    
    $duplicateData = new EconomicData([
        'type' => 'Core CPI',
        'release_date' => '2024-02-01', // Same date and type
        'time' => '08:30:00',
        'actual' => 3.2, // Different actual value
        'forecast' => 2.8,
        'previous' => 2.9
    ]);
    
    $strategies = [
        EconomicDataStorageService::DUPLICATE_SKIP => 'Skip',
        EconomicDataStorageService::DUPLICATE_UPDATE => 'Update',
        EconomicDataStorageService::DUPLICATE_ERROR => 'Error'
    ];
    
    foreach ($strategies as $strategy => $name) {
        echo "\nTesting strategy: $name\n";
        
        try {
            $storageService = new EconomicDataStorageService($strategy);
            
            // Store original data
            echo "  Storing original data...\n";
            $result1 = $storageService->storeSingleRecord($originalData, 'Core CPI');
            echo "  Result: " . ($result1['error_count'] > 0 ? 'ERROR' : 'SUCCESS') . "\n";
            
            // Store duplicate data
            echo "  Storing duplicate data...\n";
            $result2 = $storageService->storeSingleRecord($duplicateData, 'Core CPI');
            echo "  Result: " . ($result2['error_count'] > 0 ? 'ERROR' : 'SUCCESS') . "\n";
            
            if (!empty($result2['processed_records'])) {
                $record = $result2['processed_records'][0];
                echo "  Action taken: {$record['action']}\n";
            }
            
        } catch (Exception $e) {
            echo "  Expected error for $name strategy: " . $e->getMessage() . "\n";
        }
    }
}

/**
 * Example 3: Validation scenarios
 */
function example3_validation() {
    echo "\n=== Example 3: Validation Scenarios ===\n";
    
    $testCases = [
        [
            'name' => 'Valid data',
            'data' => new EconomicData([
                'type' => 'Core PPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => 2.5,
                'forecast' => 2.3,
                'previous' => 2.1
            ])
        ],
        [
            'name' => 'Missing required field',
            'data' => new EconomicData([
                'type' => 'Core PPI',
                'release_date' => null, // Missing required field
                'time' => '08:30:00',
                'actual' => 2.5
            ])
        ],
        [
            'name' => 'Extreme value',
            'data' => new EconomicData([
                'type' => 'Core CPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => 100.0, // Extreme value
                'forecast' => 2.3,
                'previous' => 2.1
            ])
        ]
    ];
    
    $storageService = new EconomicDataStorageService();
    
    foreach ($testCases as $testCase) {
        echo "\nTesting: {$testCase['name']}\n";
        
        try {
            $result = $storageService->storeSingleRecord($testCase['data'], $testCase['data']->type ?? 'Core PPI');
            
            if ($result['error_count'] > 0) {
                echo "  Validation FAILED: " . json_encode($result['errors']) . "\n";
            } else {
                echo "  Validation PASSED\n";
            }
            
        } catch (Exception $e) {
            echo "  Error: " . $e->getMessage() . "\n";
        }
    }
}

/**
 * Example 4: Service configuration
 */
function example4_configuration() {
    echo "\n=== Example 4: Service Configuration ===\n";
    
    $storageService = new EconomicDataStorageService();
    
    // Display current configuration
    echo "Default configuration:\n";
    $stats = $storageService->getServiceStats();
    echo "  Duplicate Strategy: {$stats['duplicate_strategy']}\n";
    echo "  Validation Strict: " . ($stats['validation_strict'] ? 'true' : 'false') . "\n";
    echo "  Available Strategies: " . implode(', ', $stats['available_strategies']) . "\n";
    
    // Change configuration
    echo "\nChanging configuration...\n";
    $storageService->setDuplicateStrategy(EconomicDataStorageService::DUPLICATE_SKIP);
    $storageService->setValidationStrict(false);
    
    echo "New configuration:\n";
    echo "  Duplicate Strategy: {$storageService->getDuplicateStrategy()}\n";
    echo "  Validation Strict: " . ($storageService->isValidationStrict() ? 'true' : 'false') . "\n";
}

/**
 * Example 5: Working with scraper (mock example)
 */
function example5_scraperIntegration() {
    echo "\n=== Example 5: Scraper Integration (Mock) ===\n";
    
    try {
        // Initialize scraper and storage service
        $scraper = new EconomicDataScraper();
        $storageService = new EconomicDataStorageService();
        
        echo "Scraper configuration:\n";
        $scraperStats = $scraper->getStats();
        echo "  User Agent: {$scraperStats['user_agent']}\n";
        echo "  Timeout: {$scraperStats['timeout']} seconds\n";
        echo "  Retry Attempts: {$scraperStats['retry_attempts']}\n";
        
        // Note: Actual scraping would require internet connection and working URLs
        echo "\nNote: Actual scraping requires internet connection and is not performed in this example.\n";
        echo "To perform actual scraping and storage, use:\n";
        echo "  \$results = \$storageService->storeAllEconomicData();\n";
        echo "Or use the command-line script:\n";
        echo "  php backend/api/scripts/scrape_and_store.php\n";
        
    } catch (Exception $e) {
        echo "Error in scraper integration: " . $e->getMessage() . "\n";
    }
}

/**
 * Main function to run all examples
 */
function runExamples() {
    echo "Economic Data Storage Service Integration Examples\n";
    echo "================================================\n";
    
    echo "Note: These examples demonstrate the storage service functionality.\n";
    echo "Database operations are simulated and will not actually modify the database.\n";
    
    try {
        example1_basicStorage();
        example2_duplicateHandling();
        example3_validation();
        example4_configuration();
        example5_scraperIntegration();
        
        echo "\n=== All Examples Completed ===\n";
        echo "For actual database operations, ensure your database is configured and connected.\n";
        
    } catch (Exception $e) {
        echo "Example failed with error: " . $e->getMessage() . "\n";
        echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    }
}

// Run examples if called directly
if (php_sapi_name() === 'cli') {
    runExamples();
} else {
    echo "This script must be run from the command line.\n";
}
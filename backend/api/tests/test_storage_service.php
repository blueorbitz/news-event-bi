<?php
/**
 * Test script for EconomicDataStorageService
 * Tests data validation, duplicate handling, and storage functionality
 */

// Set error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include required files
require_once __DIR__ . '/../services/EconomicDataStorageService.php';
require_once __DIR__ . '/../models/EconomicData.php';

/**
 * Create test data
 */
function createTestData() {
    $testData = [];
    
    // Valid Core PPI data
    $testData[] = new EconomicData([
        'type' => 'Core PPI',
        'release_date' => '2024-01-15',
        'time' => '08:30:00',
        'actual' => 2.5,
        'forecast' => 2.3,
        'previous' => 2.1
    ]);
    
    // Valid Core CPI data
    $testData[] = new EconomicData([
        'type' => 'Core CPI',
        'release_date' => '2024-01-15',
        'time' => '08:30:00',
        'actual' => 3.2,
        'forecast' => 3.0,
        'previous' => 2.8
    ]);
    
    // Data with missing forecast (should still be valid)
    $testData[] = new EconomicData([
        'type' => 'Core PPI',
        'release_date' => '2024-01-16',
        'time' => '08:30:00',
        'actual' => 2.7,
        'forecast' => null,
        'previous' => 2.5
    ]);
    
    // Invalid data (missing required fields)
    $invalidData = new EconomicData([
        'type' => 'Core PPI',
        'release_date' => null, // Missing required field
        'time' => '08:30:00',
        'actual' => 2.5,
        'forecast' => 2.3,
        'previous' => 2.1
    ]);
    $testData[] = $invalidData;
    
    // Data with extreme values (should fail business validation)
    $extremeData = new EconomicData([
        'type' => 'Core CPI',
        'release_date' => '2024-01-17',
        'time' => '08:30:00',
        'actual' => 100.0, // Extreme value
        'forecast' => 3.0,
        'previous' => 2.8
    ]);
    $testData[] = $extremeData;
    
    return $testData;
}

/**
 * Test validation functionality
 */
function testValidation() {
    echo "\n=== Testing Data Validation ===\n";
    
    $storageService = new EconomicDataStorageService();
    $testData = createTestData();
    
    foreach ($testData as $index => $data) {
        echo "Testing record $index: ";
        
        // Test model validation first
        $modelValid = $data->validate();
        echo "Model: " . ($modelValid ? "VALID" : "INVALID");
        
        if (!$modelValid) {
            echo " - Errors: " . json_encode($data->getErrors());
        }
        
        // Test storage service validation (includes business logic)
        try {
            $dataType = $data->type ?? 'Core PPI';
            $result = $storageService->storeSingleRecord($data, $dataType);
            
            if ($result['error_count'] > 0) {
                echo " | Storage: INVALID - " . json_encode($result['errors']);
            } else {
                echo " | Storage: VALID";
            }
        } catch (Exception $e) {
            echo " | Storage: ERROR - " . $e->getMessage();
        }
        
        echo "\n";
    }
}

/**
 * Test duplicate handling strategies
 */
function testDuplicateHandling() {
    echo "\n=== Testing Duplicate Handling ===\n";
    
    // Create test data with potential duplicates
    $data1 = new EconomicData([
        'type' => 'Core PPI',
        'release_date' => '2024-02-01',
        'time' => '08:30:00',
        'actual' => 2.5,
        'forecast' => 2.3,
        'previous' => 2.1
    ]);
    
    $data2 = new EconomicData([
        'type' => 'Core PPI',
        'release_date' => '2024-02-01', // Same date and type as data1
        'time' => '08:30:00',
        'actual' => 2.7, // Different actual value
        'forecast' => 2.3,
        'previous' => 2.1
    ]);
    
    // Test different strategies
    $strategies = ['skip', 'update', 'error'];
    
    foreach ($strategies as $strategy) {
        echo "\nTesting strategy: $strategy\n";
        
        try {
            $storageService = new EconomicDataStorageService($strategy);
            
            // Store first record
            $result1 = $storageService->storeSingleRecord($data1, 'Core PPI');
            echo "First record: " . json_encode($result1['processed_records'][0] ?? 'No records') . "\n";
            
            // Store duplicate record
            $result2 = $storageService->storeSingleRecord($data2, 'Core PPI');
            echo "Duplicate record: " . json_encode($result2['processed_records'][0] ?? 'No records') . "\n";
            
        } catch (Exception $e) {
            echo "Error with strategy $strategy: " . $e->getMessage() . "\n";
        }
    }
}

/**
 * Test storage service configuration
 */
function testServiceConfiguration() {
    echo "\n=== Testing Service Configuration ===\n";
    
    $storageService = new EconomicDataStorageService();
    
    // Test default configuration
    echo "Default duplicate strategy: " . $storageService->getDuplicateStrategy() . "\n";
    echo "Default validation strict: " . ($storageService->isValidationStrict() ? 'true' : 'false') . "\n";
    
    // Test configuration changes
    $storageService->setDuplicateStrategy('skip');
    echo "Changed duplicate strategy: " . $storageService->getDuplicateStrategy() . "\n";
    
    $storageService->setValidationStrict(false);
    echo "Changed validation strict: " . ($storageService->isValidationStrict() ? 'true' : 'false') . "\n";
    
    // Test service stats
    $stats = $storageService->getServiceStats();
    echo "Service stats: " . json_encode($stats, JSON_PRETTY_PRINT) . "\n";
}

/**
 * Test error handling
 */
function testErrorHandling() {
    echo "\n=== Testing Error Handling ===\n";
    
    $storageService = new EconomicDataStorageService();
    
    // Test with invalid data type
    try {
        $data = new EconomicData([
            'type' => 'Invalid Type',
            'release_date' => '2024-01-15',
            'time' => '08:30:00',
            'actual' => 2.5
        ]);
        
        $result = $storageService->storeSingleRecord($data, 'Invalid Type');
        echo "Invalid data type result: " . json_encode($result) . "\n";
        
    } catch (Exception $e) {
        echo "Expected error for invalid data type: " . $e->getMessage() . "\n";
    }
    
    // Test with invalid duplicate strategy
    try {
        $storageService->setDuplicateStrategy('invalid_strategy');
        echo "Should not reach this line\n";
    } catch (Exception $e) {
        echo "Expected error for invalid strategy: " . $e->getMessage() . "\n";
    }
}

/**
 * Main test function
 */
function runTests() {
    echo "Economic Data Storage Service Tests\n";
    echo "==================================\n";
    
    try {
        testValidation();
        testServiceConfiguration();
        testErrorHandling();
        
        // Note: Duplicate handling test requires database connection
        // Uncomment the following line if you have a working database connection
        // testDuplicateHandling();
        
        echo "\n=== All Tests Completed ===\n";
        echo "Note: Duplicate handling tests require database connection and are commented out.\n";
        echo "To test with database, ensure your database is configured and uncomment the testDuplicateHandling() call.\n";
        
    } catch (Exception $e) {
        echo "Test failed with error: " . $e->getMessage() . "\n";
        echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    }
}

// Run tests if called directly
if (php_sapi_name() === 'cli') {
    runTests();
} else {
    echo "This script must be run from the command line.\n";
}
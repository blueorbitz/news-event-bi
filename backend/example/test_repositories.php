<?php
/**
 * Test script for repository classes
 * Tests basic functionality of CorePPIRepository and CoreCPIRepository
 */

require_once __DIR__ . '/api/repositories/CorePPIRepository.php';
require_once __DIR__ . '/api/repositories/CoreCPIRepository.php';

function testRepositories() {
    echo "Testing Repository Classes\n";
    echo "==========================\n\n";
    
    try {
        // Test CorePPIRepository
        echo "Testing CorePPIRepository...\n";
        $ppiRepo = new CorePPIRepository();
        
        // Test basic properties
        echo "- Table name: " . $ppiRepo->getTableName() . "\n";
        echo "- Data type: " . $ppiRepo->getDataType() . "\n";
        
        // Test count method (should work even with empty table)
        $count = $ppiRepo->count();
        echo "- Total PPI records: " . $count . "\n";
        
        // Test CoreCPIRepository
        echo "\nTesting CoreCPIRepository...\n";
        $cpiRepo = new CoreCPIRepository();
        
        // Test basic properties
        echo "- Table name: " . $cpiRepo->getTableName() . "\n";
        echo "- Data type: " . $cpiRepo->getDataType() . "\n";
        
        // Test count method (should work even with empty table)
        $count = $cpiRepo->count();
        echo "- Total CPI records: " . $count . "\n";
        
        // Test EconomicData model creation
        echo "\nTesting EconomicData model integration...\n";
        $testData = new EconomicData([
            'type' => 'Core PPI',
            'release_date' => '2024-01-15',
            'time' => '13:30:00',
            'actual' => 2.5,
            'forecast' => 2.3,
            'previous' => 2.1
        ]);
        
        if ($testData->validate()) {
            echo "- EconomicData validation: PASSED\n";
            echo "- Test data: " . $testData . "\n";
        } else {
            echo "- EconomicData validation: FAILED\n";
            echo "- Errors: " . json_encode($testData->getErrors()) . "\n";
        }
        
        // Test date range validation
        echo "\nTesting date range validation...\n";
        try {
            $dateRange = DataValidator::validateDateRange('2024-01-01', '2024-01-31');
            echo "- Date range validation: PASSED\n";
            echo "- Validated range: " . json_encode($dateRange) . "\n";
        } catch (Exception $e) {
            echo "- Date range validation: FAILED - " . $e->getMessage() . "\n";
        }
        
        // Test pagination validation
        echo "\nTesting pagination validation...\n";
        try {
            $pagination = DataValidator::validatePagination(10, 0);
            echo "- Pagination validation: PASSED\n";
            echo "- Validated pagination: " . json_encode($pagination) . "\n";
        } catch (Exception $e) {
            echo "- Pagination validation: FAILED - " . $e->getMessage() . "\n";
        }
        
        echo "\n✅ All repository tests completed successfully!\n";
        
    } catch (Exception $e) {
        echo "\n❌ Repository test failed: " . $e->getMessage() . "\n";
        echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    }
}

// Run the tests
testRepositories();
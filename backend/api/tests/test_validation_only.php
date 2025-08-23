<?php
/**
 * Test script for validation functionality only (no database required)
 * Tests data validation and business logic validation
 */

// Set error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include required files
require_once __DIR__ . '/../models/EconomicData.php';
require_once __DIR__ . '/../models/DataValidator.php';

/**
 * Test business validation logic directly
 */
function testBusinessValidation() {
    echo "\n=== Testing Business Validation Logic ===\n";
    
    // Create test cases
    $testCases = [
        [
            'name' => 'Valid data',
            'data' => [
                'type' => 'Core PPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => 2.5,
                'forecast' => 2.3,
                'previous' => 2.1
            ]
        ],
        [
            'name' => 'Extreme high value',
            'data' => [
                'type' => 'Core CPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => 100.0, // Should fail business validation
                'forecast' => 2.3,
                'previous' => 2.1
            ]
        ],
        [
            'name' => 'Extreme low value',
            'data' => [
                'type' => 'Core PPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => -100.0, // Should fail business validation
                'forecast' => 2.3,
                'previous' => 2.1
            ]
        ],
        [
            'name' => 'Future date (too far)',
            'data' => [
                'type' => 'Core CPI',
                'release_date' => '2027-01-15', // Should fail business validation
                'time' => '08:30:00',
                'actual' => 2.5,
                'forecast' => 2.3,
                'previous' => 2.1
            ]
        ],
        [
            'name' => 'Past date (too far)',
            'data' => [
                'type' => 'Core PPI',
                'release_date' => '1990-01-15', // Should fail business validation
                'time' => '08:30:00',
                'actual' => 2.5,
                'forecast' => 2.3,
                'previous' => 2.1
            ]
        ],
        [
            'name' => 'No numeric values',
            'data' => [
                'type' => 'Core CPI',
                'release_date' => '2024-01-15',
                'time' => '08:30:00',
                'actual' => null,
                'forecast' => null,
                'previous' => null
            ]
        ]
    ];
    
    foreach ($testCases as $testCase) {
        echo "\nTesting: {$testCase['name']}\n";
        
        $economicData = new EconomicData($testCase['data']);
        
        // Test model validation
        $modelValid = $economicData->validate();
        echo "  Model validation: " . ($modelValid ? "PASS" : "FAIL");
        if (!$modelValid) {
            echo " - " . json_encode($economicData->getErrors());
        }
        echo "\n";
        
        // Test business validation manually
        $businessValidation = performBusinessValidationTest($economicData);
        echo "  Business validation: " . ($businessValidation['valid'] ? "PASS" : "FAIL");
        if (!$businessValidation['valid']) {
            echo " - " . json_encode($businessValidation['errors']);
        }
        echo "\n";
    }
}

/**
 * Manual implementation of business validation for testing
 */
function performBusinessValidationTest($economicData) {
    $result = [
        'valid' => true,
        'errors' => []
    ];
    
    // Check if release date is not too far in the future
    $maxFutureDate = date('Y-m-d', strtotime('+1 year'));
    if ($economicData->releaseDate > $maxFutureDate) {
        $result['valid'] = false;
        $result['errors'][] = "Release date cannot be more than 1 year in the future";
    }
    
    // Check if release date is not too far in the past (reasonable historical limit)
    $minPastDate = date('Y-m-d', strtotime('-20 years'));
    if ($economicData->releaseDate < $minPastDate) {
        $result['valid'] = false;
        $result['errors'][] = "Release date cannot be more than 20 years in the past";
    }
    
    // Validate numeric ranges (reasonable economic indicator values)
    $numericFields = ['actual', 'forecast', 'previous'];
    foreach ($numericFields as $field) {
        if ($economicData->$field !== null) {
            // Check for reasonable economic indicator ranges (-50% to +50% typically)
            if ($economicData->$field < -50 || $economicData->$field > 50) {
                $result['valid'] = false;
                $result['errors'][] = "Value for {$field} ({$economicData->$field}) is outside reasonable range (-50 to +50)";
            }
        }
    }
    
    // Ensure at least one numeric value is present
    $hasNumericValue = false;
    foreach ($numericFields as $field) {
        if ($economicData->$field !== null) {
            $hasNumericValue = true;
            break;
        }
    }
    
    if (!$hasNumericValue) {
        $result['valid'] = false;
        $result['errors'][] = "At least one numeric value (actual, forecast, or previous) must be provided";
    }
    
    return $result;
}

/**
 * Test data validator functionality
 */
function testDataValidator() {
    echo "\n=== Testing DataValidator Functionality ===\n";
    
    // Test numeric sanitization
    $numericTests = [
        '2.5' => 2.5,
        '2.5%' => 2.5,
        'N/A' => null,
        '-' => null,
        '100.0' => 100.0,
        'invalid' => null
    ];
    
    echo "Numeric sanitization tests:\n";
    foreach ($numericTests as $input => $expected) {
        $result = DataValidator::sanitizeNumeric($input);
        $status = ($result === $expected) ? "PASS" : "FAIL";
        echo "  '$input' -> " . ($result === null ? 'null' : $result) . " [$status]\n";
    }
    
    // Test date sanitization
    $dateTests = [
        '2024-01-15' => '2024-01-15',
        'Jan 15, 2024' => '2024-01-15',
        '15/01/2024' => '2024-01-15',
        'invalid' => null
    ];
    
    echo "\nDate sanitization tests:\n";
    foreach ($dateTests as $input => $expected) {
        $result = DataValidator::sanitizeDate($input);
        $status = ($result === $expected) ? "PASS" : "FAIL";
        echo "  '$input' -> " . ($result === null ? 'null' : $result) . " [$status]\n";
    }
}

/**
 * Main test function
 */
function runValidationTests() {
    echo "Economic Data Validation Tests (No Database Required)\n";
    echo "====================================================\n";
    
    try {
        testDataValidator();
        testBusinessValidation();
        
        echo "\n=== All Validation Tests Completed ===\n";
        
    } catch (Exception $e) {
        echo "Test failed with error: " . $e->getMessage() . "\n";
        echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    }
}

// Run tests if called directly
if (php_sapi_name() === 'cli') {
    runValidationTests();
} else {
    echo "This script must be run from the command line.\n";
}
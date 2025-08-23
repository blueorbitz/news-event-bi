<?php
/**
 * Repository Usage Examples
 * Demonstrates how to use the CorePPIRepository and CoreCPIRepository classes
 */

require_once __DIR__ . '/api/repositories/CorePPIRepository.php';
require_once __DIR__ . '/api/repositories/CoreCPIRepository.php';

function demonstrateRepositoryUsage() {
    echo "Repository Usage Examples\n";
    echo "=========================\n\n";
    
    try {
        // Initialize repositories
        $ppiRepo = new CorePPIRepository();
        $cpiRepo = new CoreCPIRepository();
        
        echo "1. Basic Repository Operations\n";
        echo "------------------------------\n";
        
        // Create sample data
        $samplePPIData = new EconomicData([
            'type' => 'Core PPI',
            'release_date' => '2024-01-15',
            'time' => '13:30:00',
            'actual' => 2.5,
            'forecast' => 2.3,
            'previous' => 2.1
        ]);
        
        $sampleCPIData = new EconomicData([
            'type' => 'Core CPI',
            'release_date' => '2024-01-15',
            'time' => '13:30:00',
            'actual' => 3.2,
            'forecast' => 3.0,
            'previous' => 2.9
        ]);
        
        echo "Sample PPI Data: " . $samplePPIData . "\n";
        echo "Sample CPI Data: " . $sampleCPIData . "\n\n";
        
        echo "2. Query Operations (without inserting data)\n";
        echo "--------------------------------------------\n";
        
        // Count records
        $ppiCount = $ppiRepo->count();
        $cpiCount = $cpiRepo->count();
        echo "Current PPI records: " . $ppiCount . "\n";
        echo "Current CPI records: " . $cpiCount . "\n\n";
        
        // Find all records with pagination
        echo "Finding all PPI records (limit 10):\n";
        $ppiRecords = $ppiRepo->findAll(10, 0);
        echo "Found " . count($ppiRecords) . " PPI records\n";
        
        echo "Finding all CPI records (limit 10):\n";
        $cpiRecords = $cpiRepo->findAll(10, 0);
        echo "Found " . count($cpiRecords) . " CPI records\n\n";
        
        // Find by date range
        echo "Finding records by date range (2024-01-01 to 2024-01-31):\n";
        $ppiDateRange = $ppiRepo->findByDateRange('2024-01-01', '2024-01-31', 10, 0);
        $cpiDateRange = $cpiRepo->findByDateRange('2024-01-01', '2024-01-31', 10, 0);
        echo "PPI records in date range: " . count($ppiDateRange) . "\n";
        echo "CPI records in date range: " . count($cpiDateRange) . "\n\n";
        
        // Find by type
        echo "Finding records by type:\n";
        $ppiByType = $ppiRepo->findByType('Core PPI', 10, 0);
        $cpiByType = $cpiRepo->findByType('Core CPI', 10, 0);
        echo "PPI records by type: " . count($ppiByType) . "\n";
        echo "CPI records by type: " . count($cpiByType) . "\n\n";
        
        // Find most recent
        echo "Finding most recent records:\n";
        $recentPPI = $ppiRepo->findMostRecent();
        $recentCPI = $cpiRepo->findMostRecent();
        echo "Most recent PPI: " . ($recentPPI ? $recentPPI : "None found") . "\n";
        echo "Most recent CPI: " . ($recentCPI ? $recentCPI : "None found") . "\n\n";
        
        echo "3. Advanced Query Operations\n";
        echo "----------------------------\n";
        
        // Get statistics
        echo "Getting PPI statistics:\n";
        $ppiStats = $ppiRepo->getStatistics();
        echo "PPI Statistics: " . json_encode($ppiStats, JSON_PRETTY_PRINT) . "\n\n";
        
        echo "Getting CPI statistics:\n";
        $cpiStats = $cpiRepo->getStatistics();
        echo "CPI Statistics: " . json_encode($cpiStats, JSON_PRETTY_PRINT) . "\n\n";
        
        // Find by year and month (will return empty results for current data)
        echo "Finding records by year (2024):\n";
        $ppiByYear = $ppiRepo->findByYear(2024, 10, 0);
        $cpiByYear = $cpiRepo->findByYear(2024, 10, 0);
        echo "PPI records for 2024: " . count($ppiByYear) . "\n";
        echo "CPI records for 2024: " . count($cpiByYear) . "\n\n";
        
        echo "Finding records by month (January 2024):\n";
        $ppiByMonth = $ppiRepo->findByMonth(2024, 1, 10, 0);
        $cpiByMonth = $cpiRepo->findByMonth(2024, 1, 10, 0);
        echo "PPI records for January 2024: " . count($ppiByMonth) . "\n";
        echo "CPI records for January 2024: " . count($cpiByMonth) . "\n\n";
        
        // Find significant deviations
        echo "Finding significant deviations (threshold 0.1):\n";
        $ppiDeviations = $ppiRepo->findSignificantDeviations(0.1, 10, 0);
        $cpiDeviations = $cpiRepo->findSignificantDeviations(0.1, 10, 0);
        echo "PPI significant deviations: " . count($ppiDeviations) . "\n";
        echo "CPI significant deviations: " . count($cpiDeviations) . "\n\n";
        
        // Get monthly averages
        echo "Getting monthly averages for 2024:\n";
        $ppiMonthly = $ppiRepo->getMonthlyAverages(2024);
        $cpiMonthly = $cpiRepo->getMonthlyAverages(2024);
        echo "PPI monthly averages: " . json_encode($ppiMonthly, JSON_PRETTY_PRINT) . "\n";
        echo "CPI monthly averages: " . json_encode($cpiMonthly, JSON_PRETTY_PRINT) . "\n\n";
        
        // CPI-specific: Compare with inflation target
        echo "Comparing CPI with inflation target (2.0%):\n";
        $inflationComparison = $cpiRepo->compareWithInflationTarget(2.0);
        echo "Inflation target comparison: " . json_encode($inflationComparison, JSON_PRETTY_PRINT) . "\n\n";
        
        echo "4. Data Validation Examples\n";
        echo "---------------------------\n";
        
        // Test data validation
        echo "Testing valid data:\n";
        $validData = new EconomicData([
            'type' => 'Core PPI',
            'release_date' => '2024-01-15',
            'time' => '13:30:00',
            'actual' => 2.5,
            'forecast' => 2.3,
            'previous' => 2.1
        ]);
        
        if ($validData->validate()) {
            echo "✅ Valid data passed validation\n";
        } else {
            echo "❌ Valid data failed validation: " . json_encode($validData->getErrors()) . "\n";
        }
        
        // Test invalid data
        echo "Testing invalid data:\n";
        $invalidData = new EconomicData([
            'type' => 'Invalid Type',
            'release_date' => 'invalid-date',
            'time' => '25:70:90',
            'actual' => 'not-a-number'
        ]);
        
        if ($invalidData->validate()) {
            echo "❌ Invalid data incorrectly passed validation\n";
        } else {
            echo "✅ Invalid data correctly failed validation\n";
            echo "Errors: " . json_encode($invalidData->getErrors(), JSON_PRETTY_PRINT) . "\n";
        }
        
        echo "\n5. Repository Interface Compliance\n";
        echo "----------------------------------\n";
        
        // Verify both repositories implement the interface
        echo "CorePPIRepository implements EconomicDataRepositoryInterface: " . 
             (($ppiRepo instanceof EconomicDataRepositoryInterface) ? "✅ Yes" : "❌ No") . "\n";
        echo "CoreCPIRepository implements EconomicDataRepositoryInterface: " . 
             (($cpiRepo instanceof EconomicDataRepositoryInterface) ? "✅ Yes" : "❌ No") . "\n";
        
        echo "\n✅ All repository examples completed successfully!\n";
        echo "\nNote: To see actual data operations, you would need to:\n";
        echo "1. Ensure the database tables exist (run database initialization)\n";
        echo "2. Insert some test data using the create() method\n";
        echo "3. Run the scraper to populate real data\n";
        
    } catch (Exception $e) {
        echo "\n❌ Repository example failed: " . $e->getMessage() . "\n";
        echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
    }
}

// Run the examples
demonstrateRepositoryUsage();
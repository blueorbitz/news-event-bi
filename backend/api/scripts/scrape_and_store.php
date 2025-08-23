<?php
/**
 * Scrape and Store Economic Data Script
 * Command-line script to scrape economic data and store it in the database
 * Supports both Core PPI and Core CPI data with configurable options
 */

// Set error reporting for CLI
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include required files
require_once __DIR__ . '/../services/EconomicDataStorageService.php';
require_once __DIR__ . '/../config/Config.php';

/**
 * Display usage information
 */
function displayUsage() {
    echo "Usage: php scrape_and_store.php [options]\n\n";
    echo "Options:\n";
    echo "  --type=TYPE          Data type to scrape (ppi, cpi, all) [default: all]\n";
    echo "  --duplicate=STRATEGY Duplicate handling strategy (skip, update, error) [default: update]\n";
    echo "  --strict             Use strict validation [default: enabled]\n";
    echo "  --no-strict          Disable strict validation\n";
    echo "  --verbose            Enable verbose output\n";
    echo "  --help               Display this help message\n\n";
    echo "Examples:\n";
    echo "  php scrape_and_store.php --type=ppi --duplicate=skip\n";
    echo "  php scrape_and_store.php --type=all --verbose\n";
    echo "  php scrape_and_store.php --type=cpi --no-strict\n\n";
}

/**
 * Parse command line arguments
 */
function parseArguments($argv) {
    $options = [
        'type' => 'all',
        'duplicate' => 'update',
        'strict' => true,
        'verbose' => false,
        'help' => false
    ];
    
    for ($i = 1; $i < count($argv); $i++) {
        $arg = $argv[$i];
        
        if ($arg === '--help' || $arg === '-h') {
            $options['help'] = true;
        } elseif ($arg === '--verbose' || $arg === '-v') {
            $options['verbose'] = true;
        } elseif ($arg === '--strict') {
            $options['strict'] = true;
        } elseif ($arg === '--no-strict') {
            $options['strict'] = false;
        } elseif (strpos($arg, '--type=') === 0) {
            $options['type'] = substr($arg, 7);
        } elseif (strpos($arg, '--duplicate=') === 0) {
            $options['duplicate'] = substr($arg, 12);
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
    $validTypes = ['ppi', 'cpi', 'all'];
    $validDuplicateStrategies = ['skip', 'update', 'error'];
    
    if (!in_array($options['type'], $validTypes)) {
        echo "Error: Invalid type '{$options['type']}'. Must be one of: " . implode(', ', $validTypes) . "\n";
        return false;
    }
    
    if (!in_array($options['duplicate'], $validDuplicateStrategies)) {
        echo "Error: Invalid duplicate strategy '{$options['duplicate']}'. Must be one of: " . implode(', ', $validDuplicateStrategies) . "\n";
        return false;
    }
    
    return true;
}

/**
 * Display verbose output
 */
function verboseOutput($message, $verbose = false) {
    if ($verbose) {
        echo "[" . date('Y-m-d H:i:s') . "] $message\n";
    }
}

/**
 * Display results summary
 */
function displayResults($results, $verbose = false) {
    echo "\n=== SCRAPING AND STORAGE RESULTS ===\n";
    
    if (isset($results['core_ppi'])) {
        echo "\nCore PPI Results:\n";
        displayDataTypeResults($results['core_ppi'], $verbose);
    }
    
    if (isset($results['core_cpi'])) {
        echo "\nCore CPI Results:\n";
        displayDataTypeResults($results['core_cpi'], $verbose);
    }
    
    if (isset($results['total_processed'])) {
        echo "\nOverall Summary:\n";
        echo "  Total Processed: {$results['total_processed']}\n";
        echo "  Total Created:   {$results['total_created']}\n";
        echo "  Total Updated:   {$results['total_updated']}\n";
        echo "  Total Skipped:   {$results['total_skipped']}\n";
        echo "  Total Errors:    {$results['total_errors']}\n";
        
        if (!empty($results['errors']) && $verbose) {
            echo "\nErrors by Type:\n";
            foreach ($results['errors'] as $type => $errors) {
                echo "  $type: " . (is_array($errors) ? count($errors) : 1) . " errors\n";
            }
        }
    }
    
    echo "\n";
}

/**
 * Display results for a specific data type
 */
function displayDataTypeResults($results, $verbose = false) {
    echo "  Data Type:       {$results['data_type']}\n";
    echo "  Total Processed: {$results['total_processed']}\n";
    echo "  Created:         {$results['created_count']}\n";
    echo "  Updated:         {$results['updated_count']}\n";
    echo "  Skipped:         {$results['skipped_count']}\n";
    echo "  Errors:          {$results['error_count']}\n";
    
    if ($results['validation_errors'] > 0) {
        echo "  Validation Errors: {$results['validation_errors']}\n";
    }
    
    if ($results['duplicate_handling_errors'] > 0) {
        echo "  Duplicate Handling Errors: {$results['duplicate_handling_errors']}\n";
    }
    
    if ($verbose && !empty($results['errors'])) {
        echo "  Detailed Errors:\n";
        foreach ($results['errors'] as $index => $error) {
            echo "    Record $index: $error\n";
        }
    }
    
    if ($verbose && !empty($results['processed_records'])) {
        echo "  Processed Records:\n";
        foreach ($results['processed_records'] as $record) {
            echo "    [{$record['action']}] {$record['release_date']} - Actual: {$record['actual']}, Forecast: {$record['forecast']}\n";
        }
    }
}

/**
 * Main execution function
 */
function main($argv) {
    echo "Economic Data Scraper and Storage Tool\n";
    echo "=====================================\n\n";
    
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
    
    verboseOutput("Starting economic data scraping and storage...", $options['verbose']);
    verboseOutput("Configuration: Type={$options['type']}, Duplicate={$options['duplicate']}, Strict={$options['strict']}", $options['verbose']);
    
    try {
        // Initialize storage service
        $storageService = new EconomicDataStorageService($options['duplicate'], $options['strict']);
        
        verboseOutput("Storage service initialized", $options['verbose']);
        
        // Execute based on type
        $results = null;
        
        switch ($options['type']) {
            case 'ppi':
                verboseOutput("Scraping and storing Core PPI data...", $options['verbose']);
                $results = ['core_ppi' => $storageService->storeCorePPIData()];
                break;
                
            case 'cpi':
                verboseOutput("Scraping and storing Core CPI data...", $options['verbose']);
                $results = ['core_cpi' => $storageService->storeCoreCPIData()];
                break;
                
            case 'all':
                verboseOutput("Scraping and storing all economic data...", $options['verbose']);
                $results = $storageService->storeAllEconomicData();
                break;
        }
        
        // Display results
        if ($results) {
            displayResults($results, $options['verbose']);
            
            // Determine exit code based on results
            $hasErrors = false;
            if (isset($results['total_errors']) && $results['total_errors'] > 0) {
                $hasErrors = true;
            } elseif (isset($results['core_ppi']['error_count']) && $results['core_ppi']['error_count'] > 0) {
                $hasErrors = true;
            } elseif (isset($results['core_cpi']['error_count']) && $results['core_cpi']['error_count'] > 0) {
                $hasErrors = true;
            }
            
            if ($hasErrors) {
                echo "Completed with errors. Check the output above for details.\n";
                exit(2);
            } else {
                echo "Completed successfully!\n";
                exit(0);
            }
        } else {
            echo "Error: No results returned from storage service.\n";
            exit(1);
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
<?php
/**
 * Test script for live scraping from investing.com
 * Tests the web scraping functionality with actual website data
 */

require_once __DIR__ . '/api/services/EconomicDataScraper.php';

echo "=== Live Economic Data Scraper Test ===\n\n";

try {
    // Create scraper instance
    $config = [
        'user_agent' => 'EconomicDataBot/1.0 (Test)',
        'timeout' => 30,
        'retry_attempts' => 2,
        'retry_delay' => 1000
    ];
    
    $scraper = new EconomicDataScraper($config);
    
    echo "Testing Core PPI data scraping...\n";
    
    // Test Core PPI scraping
    try {
        $ppiData = $scraper->scrapeCorePPI();
        echo "Successfully scraped " . count($ppiData) . " Core PPI records:\n";
        
        // Show first 5 records
        $displayCount = min(5, count($ppiData));
        for ($i = 0; $i < $displayCount; $i++) {
            echo "  " . ($i + 1) . ". " . $ppiData[$i]->__toString() . "\n";
        }
        
        if (count($ppiData) > 5) {
            echo "  ... and " . (count($ppiData) - 5) . " more records\n";
        }
        
    } catch (Exception $e) {
        echo "Error scraping Core PPI data: " . $e->getMessage() . "\n";
    }
    
    echo "\n";
    
    echo "Testing Core CPI data scraping...\n";
    
    // Test Core CPI scraping
    try {
        $cpiData = $scraper->scrapeCoreCPI();
        echo "Successfully scraped " . count($cpiData) . " Core CPI records:\n";
        
        // Show first 5 records
        $displayCount = min(5, count($cpiData));
        for ($i = 0; $i < $displayCount; $i++) {
            echo "  " . ($i + 1) . ". " . $cpiData[$i]->__toString() . "\n";
        }
        
        if (count($cpiData) > 5) {
            echo "  ... and " . (count($cpiData) - 5) . " more records\n";
        }
        
    } catch (Exception $e) {
        echo "Error scraping Core CPI data: " . $e->getMessage() . "\n";
    }
    
    echo "\n=== Live scraping test completed ===\n";
    
} catch (Exception $e) {
    echo "Error during live testing: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
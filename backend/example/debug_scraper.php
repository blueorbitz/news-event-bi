<?php
/**
 * Debug script to see what HTML we're getting from investing.com
 */

require_once __DIR__ . '/api/services/EconomicDataScraper.php';

echo "=== Debug Economic Data Scraper ===\n\n";

try {
    // Create scraper instance
    $config = [
        'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'timeout' => 30,
        'retry_attempts' => 1,
        'retry_delay' => 1000
    ];
    
    $scraper = new EconomicDataScraper($config);
    
    // Use reflection to access private methods
    $reflection = new ReflectionClass($scraper);
    $fetchMethod = $reflection->getMethod('fetchHtml');
    $fetchMethod->setAccessible(true);
    
    echo "Fetching HTML from Core PPI URL...\n";
    
    try {
        $html = $fetchMethod->invoke($scraper, EconomicDataScraper::CORE_PPI_URL);
        
        echo "Successfully fetched HTML (" . strlen($html) . " characters)\n\n";
        
        // Look for table-related content
        echo "Searching for table elements...\n";
        
        if (stripos($html, '<table') !== false) {
            echo "✓ Found <table> elements\n";
        } else {
            echo "✗ No <table> elements found\n";
        }
        
        if (stripos($html, 'genTbl') !== false) {
            echo "✓ Found 'genTbl' class\n";
        } else {
            echo "✗ No 'genTbl' class found\n";
        }
        
        if (stripos($html, 'eventHistoryTable') !== false) {
            echo "✓ Found 'eventHistoryTable' ID\n";
        } else {
            echo "✗ No 'eventHistoryTable' ID found\n";
        }
        
        if (stripos($html, 'ecHistoryTbl') !== false) {
            echo "✓ Found 'ecHistoryTbl' class\n";
        } else {
            echo "✗ No 'ecHistoryTbl' class found\n";
        }
        
        // Look for economic data keywords
        echo "\nSearching for economic data keywords...\n";
        
        $keywords = ['Actual', 'Forecast', 'Previous', 'Release Date', 'Time'];
        foreach ($keywords as $keyword) {
            if (stripos($html, $keyword) !== false) {
                echo "✓ Found '$keyword'\n";
            } else {
                echo "✗ No '$keyword' found\n";
            }
        }
        
        // Save HTML to file for inspection
        $filename = 'debug_html_' . date('Y-m-d_H-i-s') . '.html';
        file_put_contents($filename, $html);
        echo "\nHTML saved to: $filename\n";
        
        // Show first 1000 characters
        echo "\nFirst 1000 characters of HTML:\n";
        echo "=====================================\n";
        echo substr($html, 0, 1000) . "\n";
        echo "=====================================\n";
        
    } catch (Exception $e) {
        echo "Error fetching HTML: " . $e->getMessage() . "\n";
    }
    
} catch (Exception $e) {
    echo "Error during debug: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
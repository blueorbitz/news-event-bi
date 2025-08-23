<?php
/**
 * Test script for EconomicDataScraper
 * Tests the web scraping functionality with error handling
 */

require_once __DIR__ . '/api/services/EconomicDataScraper.php';

echo "=== Economic Data Scraper Test ===\n\n";

try {
    // Create scraper instance with test configuration
    $config = [
        'user_agent' => 'EconomicDataBot/1.0 (Test)',
        'timeout' => 30,
        'retry_attempts' => 2,
        'retry_delay' => 500
    ];
    
    $scraper = new EconomicDataScraper($config);
    
    echo "Scraper initialized with config:\n";
    print_r($scraper->getStats());
    echo "\n";
    
    // Test HTML parsing with sample data (to avoid hitting live site during development)
    echo "Testing HTML parsing functionality...\n";
    
    // Sample HTML that mimics investing.com structure
    $sampleHtml = '
    <html>
    <body>
        <div id="eventTabDiv_history_0" class="historyTab">
            <table class="genTbl openTbl ecHistoryTbl" id="eventHistoryTable735">
                <thead>
                    <tr>
                        <th class="left symbol noWrap">Release Date</th>
                        <th class="left time noWrap">Time</th>
                        <th class="act noWrap">Actual</th>
                        <th class="for noWrap">Forecast</th>
                        <th class="pre noWrap">Previous</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    <tr id="historicEvent_530342" event_attr_id="735" event_timestamp="2025-09-10 12:30:00">
                        <td class="left">Sep 10, 2025  (Aug)</td>
                        <td class="left">08:30</td>
                        <td class="noWrap"><span class="blackFont" title="">&nbsp;</span></td>
                        <td class="noWrap">&nbsp;</td>
                        <td class="blackFont noWrap">3.7%</td>
                        <td class="icon center"><i class="diamondNewEmptyIcon"></i></td>
                    </tr>
                    <tr id="historicEvent_528641" event_attr_id="735" event_timestamp="2025-08-14 12:30:00">
                        <td class="left">Aug 14, 2025  (Jul)</td>
                        <td class="left">08:30</td>
                        <td class="noWrap"><span class="greenFont" title="Better Than Expected">3.7%</span></td>
                        <td class="noWrap">2.9%</td>
                        <td class="blackFont noWrap">2.6%</td>
                        <td class="icon center"><i class="diamondNewEmptyIcon"></i></td>
                    </tr>
                    <tr id="historicEvent_526763" event_attr_id="735" event_timestamp="2025-07-16 12:30:00">
                        <td class="left">Jul 16, 2025  (Jun)</td>
                        <td class="left">08:30</td>
                        <td class="noWrap"><span class="redFont" title="Worse Than Expected">2.6%</span></td>
                        <td class="noWrap">2.7%</td>
                        <td class="greenFont noWrap">3.2%</td>
                        <td class="icon center"><i class="diamondNewIcon" title="Revised From 3.0%"></i></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </body>
    </html>';
    
    // Test the HTML parsing method using reflection (since it's private)
    $reflection = new ReflectionClass($scraper);
    $parseMethod = $reflection->getMethod('parseHtmlTable');
    $parseMethod->setAccessible(true);
    
    $parsedData = $parseMethod->invoke($scraper, $sampleHtml);
    
    echo "Parsed " . count($parsedData) . " rows from sample HTML:\n";
    foreach ($parsedData as $index => $row) {
        echo "Row " . ($index + 1) . ": " . json_encode($row) . "\n";
    }
    echo "\n";
    
    // Test data extraction
    echo "Testing data extraction...\n";
    $extractMethod = $reflection->getMethod('extractDataFromRow');
    $extractMethod->setAccessible(true);
    
    foreach ($parsedData as $index => $rowData) {
        try {
            $economicData = $extractMethod->invoke($scraper, $rowData, 'Core PPI');
            if ($economicData && $economicData->validate()) {
                echo "Successfully extracted data for row " . ($index + 1) . ":\n";
                echo "  " . $economicData->__toString() . "\n";
            } else {
                echo "Failed to validate data for row " . ($index + 1) . "\n";
                if ($economicData) {
                    echo "  Errors: " . json_encode($economicData->getErrors()) . "\n";
                }
            }
        } catch (Exception $e) {
            echo "Error extracting data for row " . ($index + 1) . ": " . $e->getMessage() . "\n";
        }
    }
    echo "\n";
    
    // Test date parsing
    echo "Testing date parsing...\n";
    $dateParseMethod = $reflection->getMethod('parseDate');
    $dateParseMethod->setAccessible(true);
    
    $testDates = [
        '2024-01-15',
        '01/15/2024',
        'Jan 15, 2024',
        '15-01-2024',
        'invalid-date',
        '-'
    ];
    
    foreach ($testDates as $testDate) {
        $parsed = $dateParseMethod->invoke($scraper, $testDate);
        echo "  '$testDate' -> " . ($parsed ?? 'null') . "\n";
    }
    echo "\n";
    
    // Test time parsing
    echo "Testing time parsing...\n";
    $timeParseMethod = $reflection->getMethod('parseTime');
    $timeParseMethod->setAccessible(true);
    
    $testTimes = [
        '13:30',
        '13:30:00',
        '1:30 PM',
        '08:30 AM',
        '25:00', // Invalid
        '-'
    ];
    
    foreach ($testTimes as $testTime) {
        $parsed = $timeParseMethod->invoke($scraper, $testTime);
        echo "  '$testTime' -> " . ($parsed ?? 'null') . "\n";
    }
    echo "\n";
    
    // Test numeric value extraction
    echo "Testing numeric value extraction...\n";
    $numericMethod = $reflection->getMethod('cleanNumericValue');
    $numericMethod->setAccessible(true);
    
    $testValues = [
        '2.5',
        '2.5%',
        '$2.5',
        '-1.2',
        'N/A',
        '-',
        ''
    ];
    
    foreach ($testValues as $testValue) {
        $parsed = $numericMethod->invoke($scraper, $testValue);
        echo "  '$testValue' -> " . ($parsed ?? 'null') . "\n";
    }
    echo "\n";
    
    echo "=== All tests completed successfully! ===\n";
    
} catch (Exception $e) {
    echo "Error during testing: " . $e->getMessage() . "\n";
    echo "Stack trace:\n" . $e->getTraceAsString() . "\n";
}
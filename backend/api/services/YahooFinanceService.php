<?php
/**
 * Yahoo Finance API Service
 * 
 * Handles API calls to Yahoo Finance endpoints for stock data.
 * This service runs on the backend to avoid CORS issues.
 */

class YahooFinanceService {
    
    private const SEARCH_BASE_URL = 'https://query2.finance.yahoo.com/v1/finance/search';
    private const CHART_BASE_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';
    
    private $userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';
    
    /**
     * Search for stock symbols using Yahoo Finance search API
     * 
     * @param string $query Search query (stock symbol or company name)
     * @return array Search results
     * @throws Exception If API call fails
     */
    public function searchSymbols($query) {
        if (empty($query) || strlen(trim($query)) === 0) {
            throw new Exception('Search query cannot be empty');
        }
        
        $query = trim($query);
        
        // Validate query length
        if (strlen($query) > 50) {
            throw new Exception('Search query too long');
        }
        
        $searchParams = http_build_query([
            'q' => $query,
            'quotesCount' => 10,
            'newsCount' => 0,
            'enableFuzzyQuery' => 'false'
        ]);
        
        $url = self::SEARCH_BASE_URL . '?' . $searchParams;
        
        try {
            $response = $this->makeHttpRequest($url);
            return $this->transformSearchResults($response);
        } catch (Exception $e) {
            throw new Exception('Failed to search symbols: ' . $e->getMessage());
        }
    }
    
    /**
     * Get historical OHLCV data for a stock symbol
     * 
     * @param string $symbol Stock symbol (e.g., 'AAPL', 'MSFT')
     * @param string $period Time period ('1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max')
     * @return array Candlestick data
     * @throws Exception If API call fails
     */
    public function getHistoricalData($symbol, $period = '1y') {
        if (empty($symbol) || strlen(trim($symbol)) === 0) {
            throw new Exception('Stock symbol cannot be empty');
        }
        
        $symbol = strtoupper(trim($symbol));
        
        // Validate symbol format
        if (!$this->validateSymbol($symbol)) {
            throw new Exception('Invalid stock symbol format');
        }
        
        // Validate period
        if (!$this->validatePeriod($period)) {
            throw new Exception('Invalid time period. Supported periods: 1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max');
        }
        
        $searchParams = http_build_query([
            'interval' => '1d',
            'period1' => $this->getPeriodStartTimestamp('5y'),
            'period2' => time(),
            'events' => 'div%7Csplit'
        ]);
        
        $url = self::CHART_BASE_URL . '/' . $symbol . '?' . $searchParams;
        
        try {
            $response = $this->makeHttpRequest($url);
            return $this->transformChartData($response);
        } catch (Exception $e) {
            throw new Exception('Failed to fetch historical data for ' . $symbol . ': ' . $e->getMessage());
        }
    }
    
    /**
     * Validate stock symbol format
     * 
     * @param string $symbol Stock symbol to validate
     * @return bool True if valid
     */
    public function validateSymbol($symbol) {
        if (empty($symbol) || !is_string($symbol)) {
            return false;
        }
        
        $trimmedSymbol = trim($symbol);
        
        // Basic validation: 1-10 characters, letters and numbers, optionally with dots or hyphens
        return preg_match('/^[A-Za-z0-9.-]{1,10}$/', $trimmedSymbol);
    }
    
    /**
     * Make HTTP request to Yahoo Finance API
     * 
     * @param string $url URL to request
     * @return array Decoded JSON response
     * @throws Exception If request fails
     */
    private function makeHttpRequest($url) {
        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'header' => [
                    'User-Agent: ' . $this->userAgent,
                    'Accept: application/json, text/plain, */*',
                    'Accept-Language: en-US,en;q=0.9',
                    'Cache-Control: no-cache',
                    'Pragma: no-cache'
                ],
                'timeout' => 30
            ]
        ]);
        
        $response = @file_get_contents($url, false, $context);
        
        if ($response === false) {
            $error = error_get_last();
            throw new Exception('HTTP request failed: ' . ($error['message'] ?? 'Unknown error'));
        }
        
        $decodedResponse = json_decode($response, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new Exception('Invalid JSON response: ' . json_last_error_msg());
        }
        
        return $decodedResponse;
    }
    
    /**
     * Transform Yahoo Finance search response to standardized format
     * 
     * @param array $data Yahoo Finance search API response
     * @return array Transformed search results
     */
    private function transformSearchResults($data) {
        if (!isset($data['quotes']) || !is_array($data['quotes'])) {
            return [];
        }
        
        $results = [];
        
        foreach ($data['quotes'] as $quote) {
            if (empty($quote['symbol']) || empty($quote['shortname'])) {
                continue;
            }
            
            $results[] = [
                'id' => $quote['symbol'],
                'symbol' => $quote['symbol'],
                'name' => $quote['shortname'] ?? $quote['longname'] ?? $quote['symbol'],
                'type' => 'stock',
                'provider' => 'yahoo',
                'exchange' => $quote['exchDisp'] ?? $quote['exchange'] ?? null,
                'currency' => 'USD' // Yahoo Finance primarily deals with USD
            ];
        }
        
        // Limit to 10 results
        return array_slice($results, 0, 10);
    }
    
    /**
     * Transform Yahoo Finance chart response to standardized format
     * 
     * @param array $data Yahoo Finance chart API response
     * @return array Transformed candlestick data
     */
    private function transformChartData($data) {
        if (!isset($data['chart']['result'][0])) {
            throw new Exception('Invalid chart data received from Yahoo Finance');
        }
        
        $result = $data['chart']['result'][0];
        $timestamps = $result['timestamp'] ?? [];
        $quotes = $result['indicators']['quote'][0] ?? [];
        
        if (empty($timestamps) || empty($quotes)) {
            throw new Exception('Missing timestamp or quote data in Yahoo Finance response');
        }
        
        $open = $quotes['open'] ?? [];
        $high = $quotes['high'] ?? [];
        $low = $quotes['low'] ?? [];
        $close = $quotes['close'] ?? [];
        $volume = $quotes['volume'] ?? [];
        
        if (empty($open) || empty($high) || empty($low) || empty($close)) {
            throw new Exception('Missing OHLC data in Yahoo Finance response');
        }
        
        $candlestickData = [];
        
        for ($i = 0; $i < count($timestamps); $i++) {
            // Skip entries with null values
            if (is_null($open[$i]) || is_null($high[$i]) || is_null($low[$i]) || is_null($close[$i])) {
                continue;
            }
            
            $candlestickData[] = [
                'timestamp' => $timestamps[$i] * 1000, // Convert to milliseconds
                'open' => (float)$open[$i],
                'high' => (float)$high[$i],
                'low' => (float)$low[$i],
                'close' => (float)$close[$i],
                'volume' => isset($volume[$i]) ? (float)$volume[$i] : 0
            ];
        }
        
        return $candlestickData;
    }
    
    /**
     * Validate time period
     * 
     * @param string $period Time period to validate
     * @return bool True if valid
     */
    private function validatePeriod($period) {
        $validPeriods = ['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max'];
        return in_array($period, $validPeriods);
    }
    
    /**
     * Get start timestamp for a given period
     * 
     * @param string $period Time period
     * @return int Start timestamp in seconds
     */
    private function getPeriodStartTimestamp($period) {
        $now = time();
        $oneDay = 24 * 60 * 60;
        
        switch ($period) {
            case '1d':
                return $now - $oneDay;
            case '5d':
                return $now - (5 * $oneDay);
            case '1mo':
                return $now - (30 * $oneDay);
            case '3mo':
                return $now - (90 * $oneDay);
            case '6mo':
                return $now - (180 * $oneDay);
            case '1y':
                return $now - (365 * $oneDay);
            case '2y':
                return $now - (2 * 365 * $oneDay);
            case '5y':
                return $now - (5 * 365 * $oneDay);
            case '10y':
                return $now - (10 * 365 * $oneDay);
            case 'ytd':
                // Start of current year
                return mktime(0, 0, 0, 1, 1, date('Y'));
            case 'max':
                // 20 years ago (Yahoo Finance limitation)
                return $now - (20 * 365 * $oneDay);
            default:
                return $now - (365 * $oneDay); // Default to 1 year
        }
    }
}
?>
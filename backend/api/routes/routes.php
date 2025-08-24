<?php
/**
 * Route definitions for the API
 * Define all available routes and their handlers here
 * 
 * All route handlers now receive two parameters:
 * - $params: Array of route parameters extracted from URL
 * - $router: Router instance with JSON handling methods
 */

// Define routes using the router
// Basic health check route
$router->addRoute('GET', 'api/health', function($params = [], $router = null) {
    $router->sendJsonResponse([
        'status' => 'OK', 
        'server_time' => date('Y-m-d H:i:s'),
        'php_version' => PHP_VERSION
    ], 'Backend is running successfully');
});

// Example route with parameter (demonstrates parameter extraction)
$router->addRoute('GET', 'api/test/{id}', function($params = [], $router = null) {
    if (empty($params['id'])) {
        $router->sendErrorResponse('ID parameter is required', 400);
    }
    
    $router->sendJsonResponse([
        'message' => 'Route with parameter working',
        'id' => $params['id'],
        'id_type' => gettype($params['id']),
        'all_params' => $params
    ]);
});

// Example route with multiple parameters
$router->addRoute('GET', 'api/users/{userId}/posts/{postId}', function($params = [], $router = null) {
    if (empty($params['userId']) || empty($params['postId'])) {
        $router->sendErrorResponse('Both userId and postId parameters are required', 400);
    }
    
    $router->sendJsonResponse([
        'message' => 'Multiple parameters extracted successfully',
        'userId' => $params['userId'],
        'postId' => $params['postId'],
        'all_params' => $params
    ]);
});

// Example POST route that demonstrates JSON request body parsing
$router->addRoute('POST', 'api/test/json', function($params = [], $router = null) {
    $jsonData = $router->getJsonInput();
    
    if (empty($jsonData)) {
        $router->sendErrorResponse('JSON request body is required', 400);
    }
    
    $router->sendJsonResponse([
        'message' => 'JSON data received and processed',
        'received_data' => $jsonData,
        'data_keys' => array_keys($jsonData),
        'request_method' => $_SERVER['REQUEST_METHOD']
    ], 'JSON request processed successfully');
});

// Database health check route
$router->addRoute('GET', 'api/db/health', function($params = [], $router = null) {
    try {
        require_once __DIR__ . '/../database/DatabaseManager.php';
        
        $db = DatabaseManager::getInstance();
        $result = $db->testConnection();
        
        if ($result['success']) {
            $router->sendJsonResponse($result, 'Database connection successful');
        } else {
            $router->sendErrorResponse('Database connection failed: ' . $result['error'], 503);
        }
    } catch (Exception $e) {
        $router->sendErrorResponse('Database error: ' . $e->getMessage(), 503);
    }
});

// Core PPI API endpoint
$router->addRoute('GET', 'api/core-ppi', function($params = [], $router = null) {
    try {
        require_once __DIR__ . '/../repositories/CorePPIRepository.php';
        require_once __DIR__ . '/../models/EconomicData.php';
        require_once __DIR__ . '/../models/DataValidator.php';
        
        $repository = new CorePPIRepository();
        
        // Get query parameters
        $startDate = isset($_GET['start_date']) ? $_GET['start_date'] : null;
        $endDate = isset($_GET['end_date']) ? $_GET['end_date'] : null;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 100;
        $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
        
        // Validate pagination parameters
        if ($limit < 1 || $limit > 1000) {
            $router->sendErrorResponse('Limit must be between 1 and 1000', 400);
        }
        
        if ($offset < 0) {
            $router->sendErrorResponse('Offset must be non-negative', 400);
        }
        
        // Fetch data based on date range
        if ($startDate || $endDate) {
            // Validate date formats
            if ($startDate && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate)) {
                $router->sendErrorResponse('start_date must be in YYYY-MM-DD format', 400);
            }
            if ($endDate && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate)) {
                $router->sendErrorResponse('end_date must be in YYYY-MM-DD format', 400);
            }
            
            $data = $repository->findByDateRange($startDate, $endDate, $limit, $offset);
            $totalRecords = $repository->count($startDate, $endDate);
        } else {
            $data = $repository->findAll($limit, $offset);
            $totalRecords = $repository->count();
        }
        
        // Convert EconomicData objects to arrays
        $dataArray = [];
        foreach ($data as $item) {
            $dataArray[] = $item->toArray();
        }
        
        // Prepare response with metadata
        $response = [
            'data' => $dataArray,
            'meta' => [
                'total_records' => $totalRecords,
                'returned_records' => count($dataArray),
                'limit' => $limit,
                'offset' => $offset,
                'start_date' => $startDate,
                'end_date' => $endDate
            ]
        ];
        
        $router->sendJsonResponse($response, 'Core PPI data retrieved successfully');
        
    } catch (Exception $e) {
        $router->sendErrorResponse('Failed to retrieve Core PPI data: ' . $e->getMessage(), 500);
    }
});

// Core CPI API endpoint
$router->addRoute('GET', 'api/core-cpi', function($params = [], $router = null) {
    try {
        require_once __DIR__ . '/../repositories/CoreCPIRepository.php';
        require_once __DIR__ . '/../models/EconomicData.php';
        require_once __DIR__ . '/../models/DataValidator.php';
        
        $repository = new CoreCPIRepository();
        
        // Get query parameters
        $startDate = isset($_GET['start_date']) ? $_GET['start_date'] : null;
        $endDate = isset($_GET['end_date']) ? $_GET['end_date'] : null;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 100;
        $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
        
        // Validate pagination parameters
        if ($limit < 1 || $limit > 1000) {
            $router->sendErrorResponse('Limit must be between 1 and 1000', 400);
        }
        
        if ($offset < 0) {
            $router->sendErrorResponse('Offset must be non-negative', 400);
        }
        
        // Fetch data based on date range
        if ($startDate || $endDate) {
            // Validate date formats
            if ($startDate && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate)) {
                $router->sendErrorResponse('start_date must be in YYYY-MM-DD format', 400);
            }
            if ($endDate && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate)) {
                $router->sendErrorResponse('end_date must be in YYYY-MM-DD format', 400);
            }
            
            $data = $repository->findByDateRange($startDate, $endDate, $limit, $offset);
            $totalRecords = $repository->count($startDate, $endDate);
        } else {
            $data = $repository->findAll($limit, $offset);
            $totalRecords = $repository->count();
        }
        
        // Convert EconomicData objects to arrays
        $dataArray = [];
        foreach ($data as $item) {
            $dataArray[] = $item->toArray();
        }
        
        // Prepare response with metadata
        $response = [
            'data' => $dataArray,
            'meta' => [
                'total_records' => $totalRecords,
                'returned_records' => count($dataArray),
                'limit' => $limit,
                'offset' => $offset,
                'start_date' => $startDate,
                'end_date' => $endDate
            ]
        ];
        
        $router->sendJsonResponse($response, 'Core CPI data retrieved successfully');
        
    } catch (Exception $e) {
        $router->sendErrorResponse('Failed to retrieve Core CPI data: ' . $e->getMessage(), 500);
    }
});

// Yahoo Finance search endpoint
$router->addRoute('GET', 'api/yahoo/search', function($params = [], $router = null) {
    try {
        require_once __DIR__ . '/../services/YahooFinanceService.php';
        
        $query = isset($_GET['q']) ? $_GET['q'] : '';
        
        if (empty($query)) {
            $router->sendErrorResponse('Query parameter "q" is required', 400);
        }
        
        $yahooService = new YahooFinanceService();
        $results = $yahooService->searchSymbols($query);
        
        $router->sendJsonResponse([
            'quotes' => $results,
            'count' => count($results),
            'query' => $query
        ], 'Search completed successfully');
        
    } catch (Exception $e) {
        $router->sendErrorResponse('Search failed: ' . $e->getMessage(), 500);
    }
});

// Yahoo Finance historical data endpoint
$router->addRoute('GET', 'api/yahoo/chart/{symbol}', function($params = [], $router = null) {
    try {
        require_once __DIR__ . '/../services/YahooFinanceService.php';
        
        if (empty($params['symbol'])) {
            $router->sendErrorResponse('Symbol parameter is required', 400);
        }
        
        $symbol = $params['symbol'];
        $period = isset($_GET['period']) ? $_GET['period'] : '1y';
        
        $yahooService = new YahooFinanceService();
        $data = $yahooService->getHistoricalData($symbol, $period);
        
        $router->sendJsonResponse([
            'chart' => [
                'result' => [
                    [
                        'symbol' => $symbol,
                        'timestamp' => array_column($data, 'timestamp'),
                        'indicators' => [
                            'quote' => [
                                [
                                    'open' => array_column($data, 'open'),
                                    'high' => array_column($data, 'high'),
                                    'low' => array_column($data, 'low'),
                                    'close' => array_column($data, 'close'),
                                    'volume' => array_column($data, 'volume')
                                ]
                            ]
                        ]
                    ]
                ]
            ]
        ], 'Historical data retrieved successfully');
        
    } catch (Exception $e) {
        $router->sendErrorResponse('Failed to retrieve historical data: ' . $e->getMessage(), 500);
    }
});

// Yahoo Finance symbol validation endpoint
$router->addRoute('GET', 'api/yahoo/validate/{symbol}', function($params = [], $router = null) {
    try {
        require_once __DIR__ . '/../services/YahooFinanceService.php';
        
        if (empty($params['symbol'])) {
            $router->sendErrorResponse('Symbol parameter is required', 400);
        }
        
        $symbol = $params['symbol'];
        $yahooService = new YahooFinanceService();
        $isValid = $yahooService->validateSymbol($symbol);
        
        $router->sendJsonResponse([
            'symbol' => $symbol,
            'valid' => $isValid
        ], 'Symbol validation completed');
        
    } catch (Exception $e) {
        $router->sendErrorResponse('Validation failed: ' . $e->getMessage(), 500);
    }
});
?>
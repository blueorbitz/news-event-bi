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

// Example routes for different HTTP methods (to be implemented in later tasks)
// $router->addRoute('GET', 'api/data', function($params = []) {
//     // Will be implemented in task 10
// });

// $router->addRoute('POST', 'api/data', function($params = []) {
//     // Will be implemented in task 10
// });
?>
<?php
/**
 * Route definitions for the API
 * Define all available routes and their handlers here
 */

// Helper function to send JSON response
function sendJsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode([
        'success' => $statusCode < 400,
        'data' => $data,
        'timestamp' => date('c')
    ]);
}

// Helper function to send error response
function sendErrorResponse($message, $code = 400) {
    http_response_code($code);
    echo json_encode([
        'success' => false,
        'error' => [
            'code' => $code,
            'message' => $message
        ],
        'timestamp' => date('c')
    ]);
}

// Helper function to get JSON input
function getJsonInput() {
    $input = file_get_contents('php://input');
    return json_decode($input, true);
}

// Define routes using the router
// Basic health check route
$router->addRoute('GET', 'api/health', function($params = []) {
    sendJsonResponse(['status' => 'OK', 'message' => 'Backend is running']);
});

// Example route with parameter (demonstrates parameter extraction)
$router->addRoute('GET', 'api/test/{id}', function($params = []) {
    sendJsonResponse([
        'message' => 'Route with parameter working',
        'id' => $params['id'] ?? null,
        'all_params' => $params
    ]);
});

// Example route with multiple parameters
$router->addRoute('GET', 'api/users/{userId}/posts/{postId}', function($params = []) {
    sendJsonResponse([
        'message' => 'Multiple parameters extracted',
        'userId' => $params['userId'] ?? null,
        'postId' => $params['postId'] ?? null,
        'all_params' => $params
    ]);
});

// Example routes for different HTTP methods (to be implemented in later tasks)
// $router->addRoute('GET', 'api/data', function($params = []) {
//     // Will be implemented in task 10
// });

// $router->addRoute('POST', 'api/data', function($params = []) {
//     // Will be implemented in task 10
// });
?>
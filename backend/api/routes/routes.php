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

// Define routes
$routes['GET']['api/health'] = function() {
    sendJsonResponse(['status' => 'OK', 'message' => 'Backend is running']);
};

// Example routes (to be implemented in later tasks)
// $routes['GET']['api/data'] = function() {
//     // Will be implemented in task 10
// };

// $routes['POST']['api/data'] = function() {
//     // Will be implemented in task 10
// };
?>
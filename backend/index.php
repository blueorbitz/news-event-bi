<?php
/**
 * Main entry point for the PHP backend API
 * Handles routing and basic request processing
 */

// Enable CORS for development
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

// Handle preflight OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Get request method and path
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Remove leading slash for consistent routing
$path = ltrim($path, '/');

// Basic routing structure
$routes = [
    'GET' => [],
    'POST' => [],
    'PUT' => [],
    'DELETE' => []
];

// Load route definitions
require_once __DIR__ . '/api/routes/routes.php';

// Find matching route
$handler = null;
if (isset($routes[$method])) {
    foreach ($routes[$method] as $route => $routeHandler) {
        if ($route === $path) {
            $handler = $routeHandler;
            break;
        }
    }
}

// Execute route handler or return 404
if ($handler && is_callable($handler)) {
    try {
        $handler();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => [
                'code' => 500,
                'message' => 'Internal server error'
            ],
            'timestamp' => date('c')
        ]);
    }
} else {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error' => [
            'code' => 404,
            'message' => 'Route not found'
        ],
        'timestamp' => date('c')
    ]);
}
?>
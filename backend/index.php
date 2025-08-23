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

/**
 * Simple Router Class
 * Handles URL path parsing, route matching, and parameter extraction
 */
class Router {
    private $routes = [
        'GET' => [],
        'POST' => [],
        'PUT' => [],
        'DELETE' => []
    ];
    
    /**
     * Add a route to the router
     */
    public function addRoute($method, $pattern, $handler) {
        $this->routes[strtoupper($method)][$pattern] = $handler;
    }
    
    /**
     * Parse URL path and extract route parameters
     */
    private function parseRoute($pattern, $path) {
        // Convert route pattern to regex
        // Replace {param} with named capture groups
        $regex = preg_replace('/\{([^}]+)\}/', '(?P<$1>[^/]+)', $pattern);
        $regex = '#^' . $regex . '$#';
        
        if (preg_match($regex, $path, $matches)) {
            // Extract only named parameters
            $params = [];
            foreach ($matches as $key => $value) {
                if (is_string($key)) {
                    $params[$key] = $value;
                }
            }
            return $params;
        }
        
        return false;
    }
    
    /**
     * Find matching route and extract parameters
     */
    public function match($method, $path) {
        if (!isset($this->routes[$method])) {
            return false;
        }
        
        foreach ($this->routes[$method] as $pattern => $handler) {
            // Try exact match first
            if ($pattern === $path) {
                return ['handler' => $handler, 'params' => []];
            }
            
            // Try pattern match with parameters
            $params = $this->parseRoute($pattern, $path);
            if ($params !== false) {
                return ['handler' => $handler, 'params' => $params];
            }
        }
        
        return false;
    }
    
    /**
     * Handle the request
     */
    public function handleRequest($method, $path) {
        $match = $this->match($method, $path);
        
        if ($match && is_callable($match['handler'])) {
            try {
                // Call handler with extracted parameters
                $match['handler']($match['params']);
            } catch (Exception $e) {
                $this->sendErrorResponse('Internal server error', 500);
            }
        } else {
            $this->sendErrorResponse('Route not found', 404);
        }
    }
    
    /**
     * Send error response
     */
    private function sendErrorResponse($message, $code) {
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
}

// Initialize router
$router = new Router();

// Get request method and path
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Remove leading slash for consistent routing
$path = ltrim($path, '/');

// Load route definitions
require_once __DIR__ . '/api/routes/routes.php';

// Handle the request
$router->handleRequest($method, $path);
?>
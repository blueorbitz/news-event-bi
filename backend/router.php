<?php
/**
 * Router script for PHP built-in server
 * This ensures all requests are routed through index.php
 */

// Get the requested URI
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// If the request is for a static file that exists, serve it directly
if ($uri !== '/' && file_exists(__DIR__ . $uri)) {
    return false; // Serve the requested resource as-is
}

// Otherwise, route through index.php
require_once __DIR__ . '/index.php';
?>
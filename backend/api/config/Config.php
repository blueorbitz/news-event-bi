<?php
/**
 * Configuration management class
 * Loads configuration from environment variables and provides access methods
 */

class Config {
    private static $config = [];
    private static $loaded = false;
    
    /**
     * Load configuration from environment variables
     */
    public static function load() {
        if (self::$loaded) {
            return;
        }
        
        // Load environment variables from .env file if it exists
        self::loadEnvFile();
        
        // Database configuration
        self::$config['database'] = [
            'host' => self::getEnv('DB_HOST', 'localhost'),
            'port' => self::getEnv('DB_PORT', '3306'),
            'name' => self::getEnv('DB_NAME', 'economic_data'),
            'user' => self::getEnv('DB_USER', 'root'),
            'password' => self::getEnv('DB_PASS', ''),
            'charset' => self::getEnv('DB_CHARSET', 'utf8mb4')
        ];
        
        // Application configuration
        self::$config['app'] = [
            'env' => self::getEnv('APP_ENV', 'development'),
            'log_level' => self::getEnv('LOG_LEVEL', 'debug')
        ];
        
        // Scraper configuration
        self::$config['scraper'] = [
            'user_agent' => self::getEnv('SCRAPER_USER_AGENT', 'EconomicDataBot/1.0'),
            'delay_ms' => (int)self::getEnv('SCRAPER_DELAY_MS', '1000')
        ];
        
        self::$loaded = true;
    }
    
    /**
     * Get configuration value by key
     */
    public static function get($key, $default = null) {
        if (!self::$loaded) {
            self::load();
        }
        
        $keys = explode('.', $key);
        $value = self::$config;
        
        foreach ($keys as $k) {
            if (!isset($value[$k])) {
                return $default;
            }
            $value = $value[$k];
        }
        
        return $value;
    }
    
    /**
     * Get database configuration
     */
    public static function getDatabaseConfig() {
        return self::get('database', []);
    }
    
    /**
     * Get scraper configuration
     */
    public static function getScraperConfig() {
        return self::get('scraper', []);
    }
    
    /**
     * Get environment variable with default value
     */
    private static function getEnv($key, $default = null) {
        $value = getenv($key);
        if ($value === false) {
            $value = $_ENV[$key] ?? $default;
        }
        return $value;
    }
    
    /**
     * Load environment variables from .env file
     */
    private static function loadEnvFile() {
        $envFile = __DIR__ . '/../../.env';
        
        if (!file_exists($envFile)) {
            return;
        }
        
        $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        
        foreach ($lines as $line) {
            // Skip comments
            if (strpos(trim($line), '#') === 0) {
                continue;
            }
            
            // Parse key=value pairs
            if (strpos($line, '=') !== false) {
                list($key, $value) = explode('=', $line, 2);
                $key = trim($key);
                $value = trim($value);
                
                // Remove quotes if present
                if (preg_match('/^(["\'])(.*)\\1$/', $value, $matches)) {
                    $value = $matches[2];
                }
                
                // Set environment variable
                if (!getenv($key)) {
                    putenv("$key=$value");
                    $_ENV[$key] = $value;
                }
            }
        }
    }
}
<?php
/**
 * Database connection manager using PDO
 * Handles database connections with proper error handling and connection reuse
 */

require_once __DIR__ . '/../config/Config.php';

class DatabaseManager {
    private static $instance = null;
    private $connection = null;
    private $config = [];
    
    /**
     * Private constructor to prevent direct instantiation
     */
    private function __construct() {
        Config::load();
        $this->config = Config::getDatabaseConfig();
    }
    
    /**
     * Get singleton instance
     */
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    /**
     * Get database connection
     * Creates connection if it doesn't exist or reconnects if connection is lost
     */
    public function getConnection() {
        if ($this->connection === null || !$this->isConnectionAlive()) {
            $this->connect();
        }
        return $this->connection;
    }
    
    /**
     * Establish database connection
     */
    private function connect() {
        try {
            $dsn = sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=%s',
                $this->config['host'],
                $this->config['port'],
                $this->config['name'],
                $this->config['charset']
            );
            
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES {$this->config['charset']} COLLATE {$this->config['charset']}_unicode_ci"
            ];
            
            $this->connection = new PDO(
                $dsn,
                $this->config['user'],
                $this->config['password'],
                $options
            );
            
            // Test the connection
            $this->connection->query('SELECT 1');
            
        } catch (PDOException $e) {
            $this->logError('Database connection failed', $e);
            throw new Exception('Database connection failed: ' . $e->getMessage());
        }
    }
    
    /**
     * Check if connection is alive
     */
    private function isConnectionAlive() {
        if ($this->connection === null) {
            return false;
        }
        
        try {
            $this->connection->query('SELECT 1');
            return true;
        } catch (PDOException $e) {
            return false;
        }
    }
    
    /**
     * Execute a prepared statement with parameters
     */
    public function execute($sql, $params = []) {
        try {
            $connection = $this->getConnection();
            $stmt = $connection->prepare($sql);
            $stmt->execute($params);
            return $stmt;
        } catch (PDOException $e) {
            $this->logError('Query execution failed', $e, ['sql' => $sql, 'params' => $params]);
            throw new Exception('Database query failed: ' . $e->getMessage());
        }
    }
    
    /**
     * Execute a query and return all results
     */
    public function fetchAll($sql, $params = []) {
        $stmt = $this->execute($sql, $params);
        return $stmt->fetchAll();
    }
    
    /**
     * Execute a query and return single result
     */
    public function fetchOne($sql, $params = []) {
        $stmt = $this->execute($sql, $params);
        return $stmt->fetch();
    }
    
    /**
     * Execute a query and return single column value
     */
    public function fetchColumn($sql, $params = []) {
        $stmt = $this->execute($sql, $params);
        return $stmt->fetchColumn();
    }
    
    /**
     * Insert data and return last insert ID
     */
    public function insert($sql, $params = []) {
        $this->execute($sql, $params);
        return $this->getConnection()->lastInsertId();
    }
    
    /**
     * Begin transaction
     */
    public function beginTransaction() {
        return $this->getConnection()->beginTransaction();
    }
    
    /**
     * Commit transaction
     */
    public function commit() {
        return $this->getConnection()->commit();
    }
    
    /**
     * Rollback transaction
     */
    public function rollback() {
        return $this->getConnection()->rollback();
    }
    
    /**
     * Check if a table exists
     */
    public function tableExists($tableName) {
        try {
            $sql = "SELECT 1 FROM information_schema.tables 
                    WHERE table_schema = ? AND table_name = ? LIMIT 1";
            $result = $this->fetchOne($sql, [$this->config['name'], $tableName]);
            return $result !== false;
        } catch (Exception $e) {
            $this->logError('Table existence check failed', $e, ['table' => $tableName]);
            return false;
        }
    }
    
    /**
     * Test database connection
     */
    public function testConnection() {
        try {
            $connection = $this->getConnection();
            $result = $connection->query('SELECT VERSION() as version, NOW() as current_time')->fetch();
            return [
                'success' => true,
                'mysql_version' => $result['version'],
                'current_time' => $result['current_time'],
                'database' => $this->config['name']
            ];
        } catch (Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Log database errors
     */
    private function logError($message, $exception, $context = []) {
        $logData = [
            'timestamp' => date('Y-m-d H:i:s'),
            'message' => $message,
            'error' => $exception->getMessage(),
            'file' => $exception->getFile(),
            'line' => $exception->getLine(),
            'context' => $context
        ];
        
        // Log to error log (in production, consider using a proper logging library)
        error_log('Database Error: ' . json_encode($logData));
    }
    
    /**
     * Close connection
     */
    public function close() {
        $this->connection = null;
    }
    
    /**
     * Prevent cloning
     */
    private function __clone() {}
    
    /**
     * Prevent unserialization
     */
    public function __wakeup() {
        throw new Exception("Cannot unserialize singleton");
    }
}
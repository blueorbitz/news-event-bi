<?php
/**
 * Database initialization script
 * Creates the required tables for economic data storage
 */

require_once __DIR__ . '/DatabaseManager.php';

class DatabaseInitializer {
    private $db;
    
    public function __construct() {
        $this->db = DatabaseManager::getInstance();
    }
    
    /**
     * Initialize all required tables
     */
    public function initializeTables() {
        try {
            echo "Starting database initialization...\n";
            
            // Test database connection first
            $connectionTest = $this->db->testConnection();
            if (!$connectionTest['success']) {
                throw new Exception('Database connection failed: ' . $connectionTest['error']);
            }
            
            echo "Database connection successful.\n";
            echo "MySQL Version: " . $connectionTest['mysql_version'] . "\n";
            echo "Database: " . $connectionTest['database'] . "\n\n";
            
            // Create tables
            $this->createCorePPITable();
            $this->createCoreCPITable();
            
            echo "Database initialization completed successfully!\n";
            
        } catch (Exception $e) {
            echo "Database initialization failed: " . $e->getMessage() . "\n";
            throw $e;
        }
    }
    
    /**
     * Create core_ppi_data table
     */
    private function createCorePPITable() {
        $tableName = 'core_ppi_data';
        
        if ($this->db->tableExists($tableName)) {
            echo "Table '$tableName' already exists, skipping creation.\n";
            return;
        }
        
        $sql = "
            CREATE TABLE core_ppi_data (
                id INT AUTO_INCREMENT PRIMARY KEY,
                type VARCHAR(50) NOT NULL,
                release_date DATE NOT NULL,
                time TIME,
                actual DECIMAL(10,2),
                forecast DECIMAL(10,2),
                previous DECIMAL(10,2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_release_date (release_date),
                INDEX idx_type (type),
                UNIQUE KEY unique_release (type, release_date, time)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ";
        
        $this->db->execute($sql);
        echo "Created table: $tableName\n";
    }
    
    /**
     * Create core_cpi_data table
     */
    private function createCoreCPITable() {
        $tableName = 'core_cpi_data';
        
        if ($this->db->tableExists($tableName)) {
            echo "Table '$tableName' already exists, skipping creation.\n";
            return;
        }
        
        $sql = "
            CREATE TABLE core_cpi_data (
                id INT AUTO_INCREMENT PRIMARY KEY,
                type VARCHAR(50) NOT NULL,
                release_date DATE NOT NULL,
                time TIME,
                actual DECIMAL(10,2),
                forecast DECIMAL(10,2),
                previous DECIMAL(10,2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_release_date (release_date),
                INDEX idx_type (type),
                UNIQUE KEY unique_release (type, release_date, time)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ";
        
        $this->db->execute($sql);
        echo "Created table: $tableName\n";
    }
    
    /**
     * Drop all tables (for testing/reset purposes)
     */
    public function dropTables() {
        try {
            echo "Dropping tables...\n";
            
            $tables = ['core_ppi_data', 'core_cpi_data'];
            
            foreach ($tables as $table) {
                if ($this->db->tableExists($table)) {
                    $this->db->execute("DROP TABLE $table");
                    echo "Dropped table: $table\n";
                } else {
                    echo "Table '$table' does not exist, skipping.\n";
                }
            }
            
            echo "Tables dropped successfully!\n";
            
        } catch (Exception $e) {
            echo "Failed to drop tables: " . $e->getMessage() . "\n";
            throw $e;
        }
    }
    
    /**
     * Show table information
     */
    public function showTableInfo() {
        try {
            $tables = ['core_ppi_data', 'core_cpi_data'];
            
            foreach ($tables as $table) {
                if ($this->db->tableExists($table)) {
                    echo "\nTable: $table\n";
                    echo str_repeat('-', 50) . "\n";
                    
                    // Show table structure
                    $columns = $this->db->fetchAll("DESCRIBE $table");
                    foreach ($columns as $column) {
                        echo sprintf("%-20s %-20s %s\n", 
                            $column['Field'], 
                            $column['Type'], 
                            $column['Null'] === 'NO' ? 'NOT NULL' : 'NULL'
                        );
                    }
                    
                    // Show row count
                    $count = $this->db->fetchColumn("SELECT COUNT(*) FROM $table");
                    echo "\nRows: $count\n";
                    
                } else {
                    echo "\nTable '$table' does not exist.\n";
                }
            }
            
        } catch (Exception $e) {
            echo "Failed to show table info: " . $e->getMessage() . "\n";
            throw $e;
        }
    }
}

// Command line interface
if (php_sapi_name() === 'cli') {
    $initializer = new DatabaseInitializer();
    
    $command = $argv[1] ?? 'init';
    
    switch ($command) {
        case 'init':
            $initializer->initializeTables();
            break;
            
        case 'drop':
            $initializer->dropTables();
            break;
            
        case 'reset':
            $initializer->dropTables();
            $initializer->initializeTables();
            break;
            
        case 'info':
            $initializer->showTableInfo();
            break;
            
        default:
            echo "Usage: php init.php [init|drop|reset|info]\n";
            echo "  init  - Create tables (default)\n";
            echo "  drop  - Drop all tables\n";
            echo "  reset - Drop and recreate tables\n";
            echo "  info  - Show table information\n";
            exit(1);
    }
}
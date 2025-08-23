<?php
/**
 * Simple test script to verify database connection
 * Run this script to test if the database configuration is working
 */

require_once __DIR__ . '/api/database/DatabaseManager.php';

echo "Testing database connection...\n\n";

try {
    // Test database connection
    $db = DatabaseManager::getInstance();
    $result = $db->testConnection();
    
    if ($result['success']) {
        echo "✓ Database connection successful!\n";
        echo "  MySQL Version: " . $result['mysql_version'] . "\n";
        echo "  Database: " . $result['database'] . "\n";
        echo "  Current Time: " . $result['current_time'] . "\n\n";
        
        // Test table existence
        echo "Checking tables...\n";
        $tables = ['core_ppi_data', 'core_cpi_data'];
        
        foreach ($tables as $table) {
            if ($db->tableExists($table)) {
                echo "✓ Table '$table' exists\n";
            } else {
                echo "✗ Table '$table' does not exist\n";
            }
        }
        
    } else {
        echo "✗ Database connection failed!\n";
        echo "  Error: " . $result['error'] . "\n";
    }
    
} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
}

echo "\nTest completed.\n";
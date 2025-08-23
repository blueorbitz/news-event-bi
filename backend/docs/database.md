# Database Setup and Management

This guide explains how to set up and manage the MySQL database for the economic data backend.

## Prerequisites

1. MySQL server installed and running
2. PHP with PDO MySQL extension enabled
3. Database created (default name: `economic_data`)

## Configuration

### 1. Environment Variables

Copy the example environment file and configure your database settings:

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=economic_data
DB_USER=your_username
DB_PASS=your_password
DB_CHARSET=utf8mb4

# Application Configuration
APP_ENV=development
LOG_LEVEL=debug

# Scraper Configuration
SCRAPER_USER_AGENT=EconomicDataBot/1.0
SCRAPER_DELAY_MS=1000
```

### 2. Create Database

Create the database in MySQL:

```sql
CREATE DATABASE economic_data CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Database Initialization

### Initialize Tables

Run the initialization script to create the required tables:

```bash
php api/database/init.php
```

### Available Commands

```bash
# Create tables (default)
php api/database/init.php init

# Drop all tables
php api/database/init.php drop

# Drop and recreate tables
php api/database/init.php reset

# Show table information
php api/database/init.php info
```

## Testing the Connection

### Command Line Test

Run the test script to verify your database connection:

```bash
php test_db_connection.php
```

### API Health Check

Start your PHP server and test the database health endpoint:

```bash
# Start PHP development server
php -S localhost:8000 router.php

# Test database health (in another terminal)
curl http://localhost:8000/api/db/health
```

## Database Schema

### core_ppi_data Table

| Column | Type | Description |
|--------|------|-------------|
| id | INT AUTO_INCREMENT | Primary key |
| type | VARCHAR(50) | Data type identifier |
| release_date | DATE | Date of data release |
| time | TIME | Time of data release |
| actual | DECIMAL(10,2) | Actual value |
| forecast | DECIMAL(10,2) | Forecasted value |
| previous | DECIMAL(10,2) | Previous value |
| created_at | TIMESTAMP | Record creation time |
| updated_at | TIMESTAMP | Record update time |

### core_cpi_data Table

Same structure as `core_ppi_data` table.

### Indexes

- `idx_release_date`: Index on release_date for efficient date range queries
- `idx_type`: Index on type for filtering by data type
- `unique_release`: Unique constraint on (type, release_date, time) to prevent duplicates

## Usage Examples

### Basic Connection

```php
require_once 'api/database/DatabaseManager.php';

$db = DatabaseManager::getInstance();
$connection = $db->getConnection();
```

### Execute Query

```php
$results = $db->fetchAll(
    "SELECT * FROM core_ppi_data WHERE release_date >= ? ORDER BY release_date DESC",
    ['2024-01-01']
);
```

### Insert Data

```php
$id = $db->insert(
    "INSERT INTO core_ppi_data (type, release_date, time, actual, forecast, previous) VALUES (?, ?, ?, ?, ?, ?)",
    ['Core PPI', '2024-01-15', '13:30:00', 2.5, 2.3, 2.1]
);
```

### Transaction Example

```php
try {
    $db->beginTransaction();
    
    $db->execute("INSERT INTO core_ppi_data (...) VALUES (...)", $params1);
    $db->execute("INSERT INTO core_cpi_data (...) VALUES (...)", $params2);
    
    $db->commit();
} catch (Exception $e) {
    $db->rollback();
    throw $e;
}
```

## Error Handling

The DatabaseManager class provides comprehensive error handling:

- Connection failures are logged and throw exceptions
- Query errors include context information
- Automatic reconnection for lost connections
- Prepared statements prevent SQL injection

## Security Features

- All queries use prepared statements
- Input validation and sanitization
- Connection reuse to prevent connection exhaustion
- Proper error logging without exposing sensitive information

## Troubleshooting

### Common Issues

1. **Connection refused**: Check if MySQL server is running
2. **Access denied**: Verify database credentials in .env file
3. **Database not found**: Create the database first
4. **Table doesn't exist**: Run the initialization script

### Debug Mode

Set `LOG_LEVEL=debug` in your .env file to enable detailed logging.

### Check Configuration

```php
require_once 'api/config/Config.php';
Config::load();
print_r(Config::getDatabaseConfig());
```
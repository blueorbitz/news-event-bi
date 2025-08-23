# Economic Data Repository Layer

This directory contains the repository layer for managing economic data in the database. The repository pattern provides a clean abstraction layer between the business logic and data access logic.

## Architecture

### Interface
- **EconomicDataRepositoryInterface**: Defines the contract for all economic data repositories

### Base Class
- **BaseEconomicDataRepository**: Abstract base class providing common functionality

### Concrete Implementations
- **CorePPIRepository**: Handles Core PPI (Producer Price Index) data
- **CoreCPIRepository**: Handles Core CPI (Consumer Price Index) data

## Features

### Core CRUD Operations
- `create($data)` - Insert new economic data record
- `update($id, $data)` - Update existing record
- `delete($id)` - Delete record by ID
- `findById($id)` - Find record by ID

### Query Operations
- `findAll($limit, $offset)` - Get all records with pagination
- `findByDateRange($startDate, $endDate, $limit, $offset)` - Filter by date range
- `findByType($type, $limit, $offset)` - Filter by economic data type
- `findByDate($date)` - Get records for specific date
- `findMostRecent()` - Get the most recent record
- `count($startDate, $endDate)` - Count records with optional date filtering

### Advanced Features
- `exists($releaseDate, $type)` - Check if record exists
- `upsert($data)` - Insert or update based on existing data
- `getStatistics($startDate, $endDate)` - Get statistical analysis
- `findSignificantDeviations($threshold)` - Find records with large forecast deviations
- `getMonthlyAverages($year)` - Get monthly statistical averages
- `bulkInsert($records)` - Insert multiple records in a transaction

### CPI-Specific Features
- `compareWithInflationTarget($targetRate)` - Compare CPI data with inflation targets

## Usage Examples

### Basic Usage

```php
// Initialize repositories
$ppiRepo = new CorePPIRepository();
$cpiRepo = new CoreCPIRepository();

// Create new economic data
$data = new EconomicData([
    'type' => 'Core PPI',
    'release_date' => '2024-01-15',
    'time' => '13:30:00',
    'actual' => 2.5,
    'forecast' => 2.3,
    'previous' => 2.1
]);

// Insert data
$id = $ppiRepo->create($data);

// Find records
$records = $ppiRepo->findByDateRange('2024-01-01', '2024-01-31');
$count = $ppiRepo->count();
$recent = $ppiRepo->findMostRecent();
```

### Advanced Queries

```php
// Get statistics
$stats = $ppiRepo->getStatistics('2024-01-01', '2024-12-31');

// Find significant deviations
$deviations = $ppiRepo->findSignificantDeviations(0.1);

// Get monthly averages
$monthlyAvg = $ppiRepo->getMonthlyAverages(2024);

// Compare CPI with inflation target
$comparison = $cpiRepo->compareWithInflationTarget(2.0);
```

### Bulk Operations

```php
// Bulk insert
$records = [
    new EconomicData(['type' => 'Core PPI', ...]),
    new EconomicData(['type' => 'Core PPI', ...]),
    // ... more records
];

$result = $ppiRepo->bulkInsert($records);
echo "Inserted: " . $result['success_count'] . " records";
```

## Data Validation

All repositories use the `EconomicData` model for validation:

- **Type**: Must be "Core PPI" or "Core CPI"
- **Release Date**: Required, must be in YYYY-MM-DD format
- **Time**: Optional, must be in HH:MM:SS format
- **Numeric Fields**: Optional, must be numeric if provided

## Error Handling

Repositories throw exceptions for:
- Database connection failures
- Invalid data validation
- SQL execution errors
- Parameter validation errors

## Database Tables

### core_ppi_data
```sql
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
    INDEX idx_type (type)
);
```

### core_cpi_data
```sql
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
    INDEX idx_type (type)
);
```

## Testing

Run the test scripts to verify repository functionality:

```bash
# Basic functionality test
php backend/test_repositories.php

# Comprehensive examples
php backend/repository_examples.php
```

## Dependencies

- **DatabaseManager**: For database connections
- **EconomicData**: Data model with validation
- **DataValidator**: Input validation and sanitization
- **PDO**: PHP Data Objects for database access

## Security Features

- **Prepared Statements**: All queries use prepared statements to prevent SQL injection
- **Input Validation**: All input is validated and sanitized
- **Transaction Support**: Bulk operations use database transactions
- **Error Logging**: Database errors are logged for debugging

## Performance Considerations

- **Indexing**: Tables are indexed on frequently queried columns
- **Pagination**: All list operations support pagination
- **Connection Reuse**: Database connections are reused efficiently
- **Query Optimization**: Queries are optimized for performance
# Economic Data Storage Service

This directory contains the `EconomicDataStorageService` class which handles the storage of scraped economic data with comprehensive duplicate detection, validation, and error handling.

## Features

### Data Storage
- Stores scraped Core PPI and Core CPI data in appropriate database tables
- Integrates with existing repository layer for database operations
- Supports both individual record storage and batch processing

### Duplicate Detection and Handling
- Detects duplicate records based on release date and data type
- Configurable duplicate handling strategies:
  - **Skip**: Skip duplicate records without error
  - **Update**: Update existing records with new data (default)
  - **Error**: Throw error when duplicates are found

### Data Validation
- Pre-storage validation using the EconomicData model validation
- Business logic validation (date ranges, numeric value ranges)
- Configurable validation strictness
- Detailed error reporting for validation failures

### Error Handling
- Comprehensive error tracking and reporting
- Graceful handling of validation errors, storage errors, and duplicate handling errors
- Detailed statistics and logging for troubleshooting

## Usage

### Basic Usage

```php
// Initialize the storage service
$storageService = new EconomicDataStorageService();

// Store Core PPI data (will scrape fresh data)
$ppiResults = $storageService->storeCorePPIData();

// Store Core CPI data (will scrape fresh data)
$cpiResults = $storageService->storeCoreCPIData();

// Store all economic data
$allResults = $storageService->storeAllEconomicData();
```

### Advanced Configuration

```php
// Initialize with custom duplicate handling and validation settings
$storageService = new EconomicDataStorageService(
    EconomicDataStorageService::DUPLICATE_SKIP,  // Skip duplicates
    false  // Non-strict validation
);

// Change configuration after initialization
$storageService->setDuplicateStrategy(EconomicDataStorageService::DUPLICATE_UPDATE);
$storageService->setValidationStrict(true);
```

### Store Pre-scraped Data

```php
// If you already have scraped data
$scraper = new EconomicDataScraper();
$scrapedData = $scraper->scrapeCorePPI();

// Store the pre-scraped data
$results = $storageService->storeCorePPIData($scrapedData);
```

### Store Individual Records

```php
// Create an EconomicData object
$data = new EconomicData([
    'type' => 'Core PPI',
    'release_date' => '2024-01-15',
    'time' => '08:30:00',
    'actual' => 2.5,
    'forecast' => 2.3,
    'previous' => 2.1
]);

// Store the single record
$result = $storageService->storeSingleRecord($data, 'Core PPI');
```

## Command Line Interface

Use the provided script to run scraping and storage operations from the command line:

```bash
# Store all economic data
php backend/api/scripts/scrape_and_store.php

# Store only Core PPI data
php backend/api/scripts/scrape_and_store.php --type=ppi

# Store only Core CPI data
php backend/api/scripts/scrape_and_store.php --type=cpi

# Skip duplicates instead of updating
php backend/api/scripts/scrape_and_store.php --duplicate=skip

# Enable verbose output
php backend/api/scripts/scrape_and_store.php --verbose

# Disable strict validation
php backend/api/scripts/scrape_and_store.php --no-strict
```

## Result Format

The storage service returns detailed results with statistics:

```php
[
    'data_type' => 'Core PPI',
    'total_processed' => 10,
    'created_count' => 7,
    'updated_count' => 2,
    'skipped_count' => 0,
    'error_count' => 1,
    'validation_errors' => 1,
    'duplicate_handling_errors' => 0,
    'errors' => [
        3 => 'Release date is required'
    ],
    'processed_records' => [
        [
            'index' => 0,
            'action' => 'created',
            'id' => 123,
            'release_date' => '2024-01-15',
            'actual' => 2.5,
            'forecast' => 2.3,
            'previous' => 2.1
        ],
        // ... more records
    ]
]
```

## Duplicate Handling Strategies

### Skip Strategy
```php
$storageService->setDuplicateStrategy(EconomicDataStorageService::DUPLICATE_SKIP);
```
- Skips duplicate records without error
- Useful for incremental data updates
- Preserves existing data unchanged

### Update Strategy (Default)
```php
$storageService->setDuplicateStrategy(EconomicDataStorageService::DUPLICATE_UPDATE);
```
- Updates existing records with new data
- Only updates if data has actually changed
- Maintains data freshness automatically

### Error Strategy
```php
$storageService->setDuplicateStrategy(EconomicDataStorageService::DUPLICATE_ERROR);
```
- Throws error when duplicates are found
- Useful for strict data integrity requirements
- Requires manual duplicate resolution

## Validation

### Model Validation
- Validates required fields (type, release_date)
- Validates data types and formats
- Validates economic data type against allowed values

### Business Logic Validation
- Date range validation (not too far in past/future)
- Numeric value range validation (-50% to +50%)
- Ensures at least one numeric value is present

### Validation Strictness
- **Strict mode**: All validation rules enforced
- **Non-strict mode**: More lenient validation for edge cases

## Error Handling

The service provides detailed error information:

- **Validation Errors**: Data that fails validation rules
- **Duplicate Handling Errors**: Issues with duplicate detection/handling
- **Storage Errors**: Database or repository-level errors
- **General Errors**: Unexpected errors during processing

## Testing

Run the test script to verify functionality:

```bash
php backend/api/tests/test_storage_service.php
```

The test script validates:
- Data validation functionality
- Service configuration
- Error handling
- Duplicate handling (requires database connection)

## Dependencies

- `EconomicData` model for data representation
- `DataValidator` for validation utilities
- `CorePPIRepository` and `CoreCPIRepository` for database operations
- `EconomicDataScraper` for data scraping
- Database connection via `DatabaseManager`

## Configuration

The service uses the following configuration options:

- **Duplicate Strategy**: How to handle duplicate records
- **Validation Strict**: Whether to use strict validation rules
- **Scraper Configuration**: Timeout, retry attempts, user agent, etc.

## Logging

The service logs important events and errors:
- Validation failures
- Duplicate handling decisions
- Storage errors
- Processing statistics

Check your PHP error log for detailed information about processing issues.
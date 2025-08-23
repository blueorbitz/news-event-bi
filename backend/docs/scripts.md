# Economic Data Scripts

This directory contains command-line scripts for managing economic data collection and import.

## Available Scripts

### 1. scrape_and_store.php
**Purpose**: Scrape economic data from investing.com and store in database

**Usage**:
```bash
php scrape_and_store.php [options]
```

**Quick Examples**:
```bash
# Scrape all data (Core PPI + Core CPI)
php scrape_and_store.php

# Scrape only Core PPI data with verbose output
php scrape_and_store.php --type=ppi --verbose

# Scrape Core CPI and skip duplicates
php scrape_and_store.php --type=cpi --duplicate=skip
```

**Options**:
- `--type=TYPE`: Data type (`ppi`, `cpi`, `all`) [default: all]
- `--duplicate=STRATEGY`: Duplicate handling (`skip`, `update`, `error`) [default: update]
- `--verbose`: Enable detailed output
- `--strict/--no-strict`: Validation mode [default: strict]
- `--help`: Show help message

### 2. csv_backfill.php
**Purpose**: Import historical data from CSV files

**Usage**:
```bash
php csv_backfill.php --file=PATH --type=TYPE [options]
```

**Quick Examples**:
```bash
# Import Core PPI data from CSV
php csv_backfill.php --file=../backfill-data/core-ppi.csv --type=ppi

# Import with verbose output and dry run
php csv_backfill.php --file=data.csv --type=cpi --dry-run --verbose
```

**Required Options**:
- `--file=PATH`: Path to CSV file
- `--type=TYPE`: Data type (`ppi` or `cpi`)

**Additional Options**:
- `--duplicate=STRATEGY`: Duplicate handling [default: update]
- `--delimiter=CHAR`: CSV delimiter [default: ,]
- `--no-header`: CSV has no header row
- `--batch-size=SIZE`: Batch processing size [default: 100]
- `--dry-run`: Preview without saving
- `--verbose`: Detailed output

## Data Sources

### Web Scraping Sources
- **Core PPI**: https://www.investing.com/economic-calendar/core-ppi-735
- **Core CPI**: https://www.investing.com/economic-calendar/core-cpi-736

### CSV Import
- Supports flexible CSV formats with automatic column detection
- See [CSV Import Guide](csv-import.md) for detailed format specifications

## Output Examples

### Successful Scraping
```
=== SCRAPING AND STORAGE RESULTS ===

Core PPI Results:
  Data Type:       Core PPI
  Total Processed: 25
  Created:         20
  Updated:         5
  Errors:          0

Overall Summary:
  Total Processed: 25
  Total Created:   20
  Total Updated:   5
  Total Errors:    0

Completed successfully!
```

### CSV Import Results
```
=== CSV IMPORT RESULTS ===
File: data/core_ppi.csv
Data Type: Core PPI
Total Rows: 100
Processed Rows: 98
Created: 85
Updated: 13
Errors: 2

Import completed successfully!
```

## Exit Codes

- **0**: Success
- **1**: Fatal error (configuration, file not found, invalid parameters)
- **2**: Completed with some errors

## Prerequisites

1. **PHP 7.4+** with extensions:
   - PDO MySQL
   - cURL
   - DOM
   - JSON

2. **Database Configuration**: Ensure `.env` file is properly configured

3. **Database Tables**: Run database setup first:
   ```bash
   php ../database/setup.php
   ```

## Automation

### Cron Job Example
```bash
# Daily scraping at 9:00 AM
0 9 * * * cd /path/to/backend/api/scripts && php scrape_and_store.php --type=all

# Hourly updates during market hours (weekdays 8 AM - 6 PM)
0 8-18 * * 1-5 cd /path/to/backend/api/scripts && php scrape_and_store.php --duplicate=update
```

### Monitoring Script
```bash
#!/bin/bash
# Run scraper and check for errors
cd /path/to/backend/api/scripts
php scrape_and_store.php --type=all --verbose >> /var/log/economic_scraper.log 2>&1

if [ $? -ne 0 ]; then
    echo "Scraper failed at $(date)" | mail -s "Economic Data Alert" admin@example.com
fi
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**:
   ```bash
   # Test database connection
   php ../../example/test_db_connection.php
   ```

2. **Scraping Timeout**:
   - Check internet connection
   - Verify investing.com accessibility
   - Use `--verbose` for detailed progress

3. **CSV Format Issues**:
   - Use `--dry-run --verbose` to preview import
   - Check CSV format against supported column names
   - Verify file encoding (use `--encoding` option if needed)

4. **Permission Errors**:
   ```bash
   # Ensure scripts are executable
   chmod +x *.php
   
   # Check file permissions for CSV imports
   ls -la /path/to/csv/file
   ```

### Debug Commands

```bash
# Test scraper functionality
php ../../example/test_scraper.php

# Validate CSV format
php csv_backfill.php --file=test.csv --type=ppi --dry-run --verbose

# Check database health
curl http://localhost/api/db/health
```

## Integration

These scripts integrate with:
- **Database Layer**: Uses same repositories and models as API
- **Validation System**: Consistent data validation across all entry points
- **Storage Service**: Unified storage logic for web scraping and CSV import
- **API Endpoints**: Data stored by scripts is accessible via REST API

## Documentation

- **Complete Guide**: See [Execution Guide](execution.md)
- **CSV Import Details**: See [CSV Import Guide](csv-import.md)
- **API Documentation**: Available in [API Reference](api.md)
- **Database Schema**: See [Database Guide](database.md)

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the complete execution guide
3. Test with `--dry-run` and `--verbose` options
4. Verify database and API health endpoints
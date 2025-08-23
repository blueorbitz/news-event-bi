# CSV Backfill Tool

> **Note**: This documentation has been moved to [backend/docs/csv-import.md](../../docs/csv-import.md). Please refer to the centralized documentation for the most up-to-date information.

# CSV Backfill Tool

This tool allows you to import historical economic data from CSV files into the database. It supports both Core PPI and Core CPI data with flexible CSV format handling.

## Quick Start

### Basic Usage

```bash
# Import Core PPI data
php backend/api/scripts/csv_backfill.php --file=data/core_ppi.csv --type=ppi

# Import Core CPI data
php backend/api/scripts/csv_backfill.php --file=data/core_cpi.csv --type=cpi
```

### With Options

```bash
# Import with verbose output and skip duplicates
php backend/api/scripts/csv_backfill.php --file=data/historical_ppi.csv --type=ppi --duplicate=skip --verbose

# Dry run to preview import without saving
php backend/api/scripts/csv_backfill.php --file=data/test.csv --type=cpi --dry-run --verbose
```

## Command Line Options

| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--file=PATH` | Path to CSV file (required) | - | `--file=data/ppi.csv` |
| `--type=TYPE` | Data type: `ppi` or `cpi` (required) | - | `--type=ppi` |
| `--duplicate=STRATEGY` | Duplicate handling: `skip`, `update`, `error` | `update` | `--duplicate=skip` |
| `--delimiter=CHAR` | CSV delimiter character | `,` | `--delimiter=;` |
| `--no-header` | CSV has no header row | false | `--no-header` |
| `--encoding=ENC` | File encoding | `UTF-8` | `--encoding=ISO-8859-1` |
| `--batch-size=SIZE` | Batch processing size (1-1000) | `100` | `--batch-size=50` |
| `--dry-run` | Preview import without saving | false | `--dry-run` |
| `--verbose` | Enable detailed output | false | `--verbose` |
| `--strict` | Use strict validation | true | `--strict` |
| `--no-strict` | Disable strict validation | false | `--no-strict` |
| `--help` | Show help message | false | `--help` |

## CSV Format Requirements

### Supported Column Names (Case-Insensitive)

The tool automatically detects columns based on common variations:

| Data Field | Supported Column Names |
|------------|------------------------|
| **Date** (Required) | `Date`, `Release Date`, `Release`, `DateTime`, `Timestamp` |
| **Time** (Optional) | `Time`, `Release Time`, `Hour` |
| **Actual** (Optional) | `Actual`, `Value`, `Result`, `Outcome`, `Actual Value` |
| **Forecast** (Optional) | `Forecast`, `Expected`, `Estimate`, `Prediction` |
| **Previous** (Optional) | `Previous`, `Prior`, `Last`, `Prev` |

### Sample CSV Formats

#### Format 1: Standard Headers
```csv
Date,Time,Actual,Forecast,Previous
2024-01-15,08:30:00,2.5,2.3,2.1
2024-02-15,08:30:00,2.7,2.5,2.5
```

#### Format 2: Alternative Headers
```csv
Release Date,Time,Actual Value,Expected,Prior
2024-01-15,08:30:00,3.2,3.0,2.8
2024-02-15,08:30:00,3.5,3.3,3.2
```

#### Format 3: No Headers (use --no-header)
```csv
2024-01-15,08:30:00,2.5,2.3,2.1
2024-02-15,08:30:00,2.7,2.5,2.5
```

#### Format 4: Minimal (Date + Actual only)
```csv
Date,Actual
2024-01-15,2.5
2024-02-15,2.7
```

### Supported Date Formats

The tool automatically recognizes various date formats:
- `2024-01-15` (ISO format)
- `Jan 15, 2024` (Month name)
- `15/01/2024` (DD/MM/YYYY)
- `01/15/2024` (MM/DD/YYYY)
- `15-01-2024` (DD-MM-YYYY)
- `2024/01/15` (YYYY/MM/DD)

### Supported Time Formats

- `08:30:00` (HH:MM:SS)
- `08:30` (HH:MM)
- `8:30 AM` (12-hour format)
- `1:30 PM` (12-hour format)

### Supported Numeric Formats

- `2.5` (decimal)
- `2.5%` (percentage - % removed)
- `N/A`, `-`, empty (treated as null)

## Duplicate Handling Strategies

### Update (Default)
```bash
--duplicate=update
```
- Updates existing records with new data
- Only updates if data has actually changed
- Recommended for refreshing historical data

### Skip
```bash
--duplicate=skip
```
- Skips duplicate records without error
- Preserves existing data unchanged
- Useful for incremental imports

### Error
```bash
--duplicate=error
```
- Stops import when duplicates are found
- Useful for ensuring data integrity
- Requires manual duplicate resolution

## Examples

### Example 1: Basic Import
```bash
php backend/api/scripts/csv_backfill.php --file=historical_ppi.csv --type=ppi
```

### Example 2: Import with Custom Delimiter
```bash
php backend/api/scripts/csv_backfill.php --file=data.csv --type=cpi --delimiter=";" --verbose
```

### Example 3: Import Without Headers
```bash
php backend/api/scripts/csv_backfill.php --file=raw_data.csv --type=ppi --no-header --batch-size=50
```

### Example 4: Dry Run for Testing
```bash
php backend/api/scripts/csv_backfill.php --file=test.csv --type=cpi --dry-run --verbose
```

### Example 5: Skip Duplicates with Verbose Output
```bash
php backend/api/scripts/csv_backfill.php --file=update.csv --type=ppi --duplicate=skip --verbose
```

## Output and Results

### Success Output
```
=== CSV IMPORT RESULTS ===
File: data/core_ppi.csv
Data Type: Core PPI
Total Rows: 100
Processed Rows: 98
Created: 85
Updated: 13
Skipped: 0
Errors: 2

Sample Records:
  Row 2: 2024-01-15 - Actual: 2.5, Forecast: 2.3
  Row 3: 2024-02-15 - Actual: 2.7, Forecast: 2.5
```

### Error Handling
- **Validation Errors**: Invalid dates, extreme values, missing required fields
- **Format Errors**: Malformed CSV, encoding issues
- **Database Errors**: Connection issues, constraint violations
- **File Errors**: File not found, permission issues

### Exit Codes
- `0`: Success
- `1`: Fatal error (file not found, invalid parameters)
- `2`: Completed with some errors

## Validation Rules

### Model Validation
- Required fields: `type`, `release_date`
- Valid data types: `Core PPI`, `Core CPI`
- Date format: `YYYY-MM-DD`
- Time format: `HH:MM:SS`

### Business Logic Validation
- Date range: Not more than 20 years in past, not more than 1 year in future
- Numeric range: -50% to +50% (reasonable economic indicator range)
- At least one numeric value required (actual, forecast, or previous)

### Strict vs Non-Strict Mode
- **Strict Mode** (default): All validation rules enforced
- **Non-Strict Mode**: More lenient validation for edge cases

## Performance Considerations

### Batch Processing
- Default batch size: 100 records
- Adjustable with `--batch-size` option
- Larger batches = faster processing, more memory usage
- Smaller batches = slower processing, less memory usage

### Memory Usage
- Processes files in batches to handle large files
- Memory usage scales with batch size, not file size
- Suitable for files with millions of records

### Database Performance
- Uses prepared statements for security and performance
- Batch inserts/updates for efficiency
- Proper indexing on date and type columns

## Troubleshooting

### Common Issues

#### File Not Found
```
Error: CSV file not found: data/missing.csv
```
**Solution**: Check file path and permissions

#### Invalid Data Type
```
Error: Invalid type 'invalid'. Must be one of: ppi, cpi
```
**Solution**: Use `--type=ppi` or `--type=cpi`

#### No Valid Date Found
```
Row processing error: No valid release date found in row
```
**Solution**: Ensure date column exists and has valid dates

#### Database Connection Error
```
Database connection failed: Access denied
```
**Solution**: Check database configuration in `DatabaseManager`

### Debug Tips

1. **Use Dry Run**: Test with `--dry-run` first
2. **Enable Verbose**: Use `--verbose` for detailed output
3. **Check Sample Files**: Use provided sample CSV files for testing
4. **Validate CSV**: Ensure CSV format matches expected structure
5. **Check Encoding**: Use `--encoding` option for non-UTF-8 files

## Integration with Storage Service

The CSV backfill tool integrates with the existing `EconomicDataStorageService`:
- Uses same validation rules as web scraping
- Supports same duplicate handling strategies
- Provides consistent data format and storage
- Maintains data integrity and relationships

## Sample Files

Sample CSV files are provided in `backend/api/examples/`:
- `sample_core_ppi.csv` - Core PPI data example
- `sample_core_cpi.csv` - Core CPI data example

Use these files to test the import functionality:

```bash
# Test with sample files
php backend/api/scripts/csv_backfill.php --file=backend/api/examples/sample_core_ppi.csv --type=ppi --verbose
php backend/api/scripts/csv_backfill.php --file=backend/api/examples/sample_core_cpi.csv --type=cpi --verbose
```
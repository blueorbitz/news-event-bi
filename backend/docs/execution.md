# Execution Guide

This guide provides comprehensive instructions for running the economic data scraper and using the API endpoints to access Core PPI and Core CPI data.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Web Scraping](#web-scraping)
3. [API Endpoints](#api-endpoints)
4. [CSV Data Import](#csv-data-import)
5. [Database Management](#database-management)
6. [Troubleshooting](#troubleshooting)
7. [Examples](#examples)

## Quick Start

### Prerequisites

1. **PHP 7.4+** with required extensions:
   - PDO MySQL extension
   - cURL extension
   - DOM extension
   - JSON extension

2. **MySQL Database** with proper configuration
3. **Environment Configuration** - Copy `.env.example` to `.env` and configure:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=economic_data
   DB_USER=your_username
   DB_PASS=your_password
   ```

### Initial Setup

1. **Database Setup**:
   ```bash
   # Navigate to backend directory
   cd backend
   
   # Run database setup (creates tables)
   php api/database/setup.php
   ```

2. **Test Database Connection**:
   ```bash
   php example/test_db_connection.php
   ```

3. **Verify API Health**:
   ```bash
   curl http://localhost/api/health
   ```

## Web Scraping

### Main Scraper Script

The primary script for scraping economic data from investing.com:

```bash
php backend/api/scripts/scrape_and_store.php [options]
```

### Command Line Options

| Option | Description | Default | Example |
|--------|-------------|---------|---------|
| `--type=TYPE` | Data type to scrape: `ppi`, `cpi`, `all` | `all` | `--type=ppi` |
| `--duplicate=STRATEGY` | Duplicate handling: `skip`, `update`, `error` | `update` | `--duplicate=skip` |
| `--strict` | Use strict validation | enabled | `--strict` |
| `--no-strict` | Disable strict validation | - | `--no-strict` |
| `--verbose` | Enable verbose output | disabled | `--verbose` |
| `--help` | Display help message | - | `--help` |

### Scraping Examples

#### Scrape All Data (Default)
```bash
php backend/api/scripts/scrape_and_store.php
```

#### Scrape Only Core PPI Data
```bash
php backend/api/scripts/scrape_and_store.php --type=ppi --verbose
```

#### Scrape Core CPI with Skip Duplicates
```bash
php backend/api/scripts/scrape_and_store.php --type=cpi --duplicate=skip
```

#### Verbose Output for Debugging
```bash
php backend/api/scripts/scrape_and_store.php --type=all --verbose
```

### Scraper Output

#### Success Output
```
Economic Data Scraper and Storage Tool
=====================================

=== SCRAPING AND STORAGE RESULTS ===

Core PPI Results:
  Data Type:       Core PPI
  Total Processed: 25
  Created:         20
  Updated:         5
  Skipped:         0
  Errors:          0

Core CPI Results:
  Data Type:       Core CPI
  Total Processed: 23
  Created:         18
  Updated:         5
  Skipped:         0
  Errors:          0

Overall Summary:
  Total Processed: 48
  Total Created:   38
  Total Updated:   10
  Total Skipped:   0
  Total Errors:    0

Completed successfully!
```

#### Error Handling
- **Exit Code 0**: Success
- **Exit Code 1**: Fatal error (configuration, database connection)
- **Exit Code 2**: Completed with errors (some records failed)

### Data Sources

The scraper collects data from:
- **Core PPI**: https://www.investing.com/economic-calendar/core-ppi-735
- **Core CPI**: https://www.investing.com/economic-calendar/core-cpi-736

### Scraped Data Fields

For each economic indicator, the scraper extracts:
- **Type**: "Core PPI" or "Core CPI"
- **Release Date**: Date of the economic data release
- **Time**: Time of release (if available)
- **Actual**: Actual reported value
- **Forecast**: Forecasted value
- **Previous**: Previous period value

## API Endpoints

### Base URL Structure

```
http://your-domain/api/
```

### Available Endpoints

#### 1. Health Check
```http
GET /api/health
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "OK",
    "server_time": "2024-01-15 14:30:00",
    "php_version": "8.1.0"
  },
  "message": "Backend is running successfully",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

#### 2. Database Health Check
```http
GET /api/db/health
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "connected",
    "database": "economic_data",
    "connection_time": "0.002s"
  },
  "message": "Database connection successful",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

#### 3. Core PPI Data
```http
GET /api/core-ppi
```

**Query Parameters:**
- `start_date` (optional): Start date in YYYY-MM-DD format
- `end_date` (optional): End date in YYYY-MM-DD format
- `limit` (optional): Number of records to return (1-1000, default: 100)
- `offset` (optional): Number of records to skip (default: 0)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "type": "Core PPI",
      "release_date": "2024-01-15",
      "time": "08:30:00",
      "actual": 2.5,
      "forecast": 2.3,
      "previous": 2.1,
      "created_at": "2024-01-15T09:00:00Z",
      "updated_at": "2024-01-15T09:00:00Z"
    }
  ],
  "meta": {
    "total_records": 150,
    "returned_records": 1,
    "limit": 100,
    "offset": 0,
    "start_date": "2024-01-01",
    "end_date": "2024-01-31"
  },
  "message": "Core PPI data retrieved successfully",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

#### 4. Core CPI Data
```http
GET /api/core-cpi
```

Same parameters and response format as Core PPI endpoint.

### API Usage Examples

#### Get All Core PPI Data
```bash
curl "http://localhost/api/core-ppi"
```

#### Get Core CPI Data for Date Range
```bash
curl "http://localhost/api/core-cpi?start_date=2024-01-01&end_date=2024-01-31"
```

#### Get Limited Results with Pagination
```bash
curl "http://localhost/api/core-ppi?limit=10&offset=20"
```

#### Get Recent Data (Last 30 Days)
```bash
# Calculate date 30 days ago
START_DATE=$(date -d "30 days ago" +%Y-%m-%d)
curl "http://localhost/api/core-ppi?start_date=$START_DATE"
```

### API Response Format

All API responses follow this structure:

```json
{
  "success": boolean,
  "data": object|array,
  "meta": object,
  "message": string,
  "timestamp": string
}
```

### Error Responses

#### 400 Bad Request
```json
{
  "success": false,
  "error": "start_date must be in YYYY-MM-DD format",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

#### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Failed to retrieve Core PPI data: Database connection failed",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

#### 503 Service Unavailable
```json
{
  "success": false,
  "error": "Database connection failed: Access denied",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

## CSV Data Import

For importing historical data from CSV files, see the dedicated [CSV Import Guide](csv-import.md).

### Quick CSV Import
```bash
# Import Core PPI data from CSV
php backend/api/scripts/csv_backfill.php --file=data/core_ppi.csv --type=ppi

# Import Core CPI data from CSV
php backend/api/scripts/csv_backfill.php --file=data/core_cpi.csv --type=cpi
```

## Database Management

### Database Tables

The system uses two main tables:

#### core_ppi_data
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

#### core_cpi_data
Similar structure to `core_ppi_data` table.

### Database Queries

#### Check Data Count
```sql
SELECT COUNT(*) FROM core_ppi_data;
SELECT COUNT(*) FROM core_cpi_data;
```

#### View Recent Data
```sql
SELECT * FROM core_ppi_data 
ORDER BY release_date DESC 
LIMIT 10;
```

#### Check Date Range
```sql
SELECT 
    MIN(release_date) as earliest_date,
    MAX(release_date) as latest_date,
    COUNT(*) as total_records
FROM core_ppi_data;
```

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed
**Error**: `Database connection failed: Access denied`

**Solutions**:
- Check database credentials in `.env` file
- Verify MySQL server is running
- Ensure database user has proper permissions
- Test connection: `php example/test_db_connection.php`

#### 2. Scraping Timeout
**Error**: `cURL timeout after 30 seconds`

**Solutions**:
- Check internet connection
- Verify investing.com is accessible
- Increase timeout in scraper configuration
- Use `--verbose` flag to see detailed progress

#### 3. Invalid Date Format
**Error**: `start_date must be in YYYY-MM-DD format`

**Solutions**:
- Use ISO date format: `2024-01-15`
- Check date parameter spelling
- Ensure dates are valid (not future dates beyond reasonable range)

#### 4. API Returns Empty Data
**Possible Causes**:
- No data in database for specified date range
- Database tables not created
- Incorrect API endpoint URL

**Solutions**:
- Run scraper to populate data
- Check database setup
- Verify API endpoint URL
- Use health check endpoints to verify system status

### Debug Commands

#### Test Database Connection
```bash
php backend/example/test_db_connection.php
```

#### Test Scraper (Dry Run)
```bash
php backend/example/test_scraper.php
```

#### Test API Endpoints
```bash
# Health check
curl http://localhost/api/health

# Database health
curl http://localhost/api/db/health

# Test data retrieval
curl http://localhost/api/core-ppi?limit=1
```

#### Check Logs
```bash
# Check PHP error logs
tail -f /var/log/php_errors.log

# Check web server logs
tail -f /var/log/apache2/error.log
# or
tail -f /var/log/nginx/error.log
```

## Examples

### Complete Workflow Example

```bash
# 1. Setup database
cd backend
php api/database/setup.php

# 2. Test database connection
php example/test_db_connection.php

# 3. Run initial data scraping
php api/scripts/scrape_and_store.php --type=all --verbose

# 4. Test API endpoints
curl "http://localhost/api/health"
curl "http://localhost/api/core-ppi?limit=5"
curl "http://localhost/api/core-cpi?limit=5"

# 5. Import historical data (if available)
php api/scripts/csv_backfill.php --file=data/historical_ppi.csv --type=ppi --verbose
```

### Automated Scraping Setup

#### Cron Job for Regular Updates
```bash
# Add to crontab (crontab -e)
# Run scraper every day at 9:00 AM
0 9 * * * cd /path/to/backend && php api/scripts/scrape_and_store.php --type=all >> /var/log/economic_scraper.log 2>&1

# Run scraper every hour during market hours (8 AM - 6 PM, weekdays)
0 8-18 * * 1-5 cd /path/to/backend && php api/scripts/scrape_and_store.php --type=all --duplicate=update
```

#### Monitoring Script
```bash
#!/bin/bash
# monitor_scraper.sh

LOG_FILE="/var/log/economic_scraper.log"
ERROR_EMAIL="admin@example.com"

# Run scraper
cd /path/to/backend
php api/scripts/scrape_and_store.php --type=all --verbose >> $LOG_FILE 2>&1

# Check exit code
if [ $? -ne 0 ]; then
    echo "Economic data scraper failed at $(date)" | mail -s "Scraper Alert" $ERROR_EMAIL
fi

# Check API health
curl -f http://localhost/api/health > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "API health check failed at $(date)" | mail -s "API Alert" $ERROR_EMAIL
fi
```

### Integration Examples

#### PHP Integration
```php
<?php
// Example: Fetch latest Core PPI data
$apiUrl = 'http://localhost/api/core-ppi?limit=1';
$response = file_get_contents($apiUrl);
$data = json_decode($response, true);

if ($data['success'] && !empty($data['data'])) {
    $latestPPI = $data['data'][0];
    echo "Latest Core PPI: " . $latestPPI['actual'] . "% on " . $latestPPI['release_date'];
}
?>
```

#### JavaScript Integration
```javascript
// Example: Fetch Core CPI data for chart
async function fetchCPIData(startDate, endDate) {
    const url = `/api/core-cpi?start_date=${startDate}&end_date=${endDate}&limit=100`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            return data.data.map(item => ({
                date: item.release_date,
                actual: item.actual,
                forecast: item.forecast
            }));
        }
    } catch (error) {
        console.error('Failed to fetch CPI data:', error);
    }
    
    return [];
}
```

#### Python Integration
```python
import requests
import json
from datetime import datetime, timedelta

def get_economic_data(data_type, days_back=30):
    """Fetch economic data from the API"""
    start_date = (datetime.now() - timedelta(days=days_back)).strftime('%Y-%m-%d')
    
    url = f"http://localhost/api/core-{data_type}"
    params = {
        'start_date': start_date,
        'limit': 100
    }
    
    response = requests.get(url, params=params)
    
    if response.status_code == 200:
        data = response.json()
        if data['success']:
            return data['data']
    
    return []

# Usage
ppi_data = get_economic_data('ppi', days_back=60)
cpi_data = get_economic_data('cpi', days_back=60)
```

This execution guide provides comprehensive instructions for running the economic data scraper and using the API endpoints. The documentation covers all aspects from initial setup to advanced integration examples, ensuring users can effectively utilize the system for collecting and accessing Core PPI and Core CPI data.
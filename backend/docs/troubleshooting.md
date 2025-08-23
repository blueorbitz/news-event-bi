# Troubleshooting Guide

Common issues and solutions for the Economic Data Backend system.

## Database Issues

### Connection Failed

**Error**: `Database connection failed: Access denied`

**Possible Causes**:
- Incorrect database credentials
- MySQL server not running
- Database user lacks permissions
- Network connectivity issues

**Solutions**:
1. **Check credentials in `.env` file**:
   ```bash
   cat .env | grep DB_
   ```

2. **Test MySQL connection manually**:
   ```bash
   mysql -h localhost -u your_username -p economic_data
   ```

3. **Verify MySQL server status**:
   ```bash
   # Linux/Mac
   sudo systemctl status mysql
   # or
   sudo service mysql status
   
   # Windows
   net start mysql
   ```

4. **Check database user permissions**:
   ```sql
   SHOW GRANTS FOR 'your_username'@'localhost';
   ```

5. **Test database connection script**:
   ```bash
   php backend/example/test_db_connection.php
   ```

### Table Doesn't Exist

**Error**: `Table 'economic_data.core_ppi_data' doesn't exist`

**Solutions**:
1. **Run database setup**:
   ```bash
   php backend/api/database/setup.php
   ```

2. **Check if tables exist**:
   ```sql
   USE economic_data;
   SHOW TABLES;
   ```

3. **Recreate tables if needed**:
   ```bash
   php backend/api/database/setup.php reset
   ```

### Database Connection Timeout

**Error**: `Database connection timeout`

**Solutions**:
1. **Check MySQL configuration**:
   ```sql
   SHOW VARIABLES LIKE 'wait_timeout';
   SHOW VARIABLES LIKE 'interactive_timeout';
   ```

2. **Increase timeout values in MySQL**:
   ```sql
   SET GLOBAL wait_timeout = 600;
   SET GLOBAL interactive_timeout = 600;
   ```

3. **Check network connectivity**:
   ```bash
   ping your_database_host
   telnet your_database_host 3306
   ```

## Web Scraping Issues

### Scraping Timeout

**Error**: `cURL timeout after 30 seconds`

**Solutions**:
1. **Check internet connection**:
   ```bash
   ping investing.com
   curl -I https://www.investing.com
   ```

2. **Increase timeout in scraper configuration**:
   ```env
   SCRAPER_TIMEOUT=60
   ```

3. **Use verbose mode for debugging**:
   ```bash
   php backend/api/scripts/scrape_and_store.php --verbose
   ```

4. **Test scraper manually**:
   ```bash
   php backend/example/test_scraper.php
   ```

### No Data Scraped

**Error**: `No economic data found on page`

**Possible Causes**:
- Website structure changed
- Page temporarily unavailable
- Anti-bot measures blocking requests

**Solutions**:
1. **Check if website is accessible**:
   ```bash
   curl -A "Mozilla/5.0" https://www.investing.com/economic-calendar/core-ppi-735
   ```

2. **Update User-Agent string**:
   ```env
   SCRAPER_USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36
   ```

3. **Add delay between requests**:
   ```env
   SCRAPER_DELAY_MS=2000
   ```

4. **Check scraper debug output**:
   ```bash
   php backend/example/debug_scraper.php
   ```

### Rate Limited

**Error**: `HTTP 429 Too Many Requests`

**Solutions**:
1. **Increase delay between requests**:
   ```env
   SCRAPER_DELAY_MS=3000
   ```

2. **Reduce retry attempts**:
   ```env
   SCRAPER_RETRY_ATTEMPTS=1
   ```

3. **Use different User-Agent**:
   ```env
   SCRAPER_USER_AGENT=EconomicDataBot/1.0
   ```

## API Issues

### API Returns 404

**Error**: `404 Not Found` for API endpoints

**Solutions**:
1. **Check URL rewriting configuration**:
   
   **Apache (.htaccess)**:
   ```apache
   RewriteEngine On
   RewriteCond %{REQUEST_FILENAME} !-f
   RewriteCond %{REQUEST_FILENAME} !-d
   RewriteRule ^api/(.*)$ router.php [QSA,L]
   ```

   **Nginx**:
   ```nginx
   location /api/ {
       try_files $uri $uri/ /router.php?$query_string;
   }
   ```

2. **Test with PHP built-in server**:
   ```bash
   php -S localhost:8000 router.php
   curl http://localhost:8000/api/health
   ```

3. **Check router.php file exists and is accessible**:
   ```bash
   ls -la router.php
   php -l router.php  # Check syntax
   ```

### API Returns Empty Data

**Error**: API returns success but empty data array

**Possible Causes**:
- No data in database
- Date range filters exclude all data
- Database query issues

**Solutions**:
1. **Check if data exists in database**:
   ```sql
   SELECT COUNT(*) FROM core_ppi_data;
   SELECT COUNT(*) FROM core_cpi_data;
   ```

2. **Run scraper to populate data**:
   ```bash
   php backend/api/scripts/scrape_and_store.php --verbose
   ```

3. **Test without date filters**:
   ```bash
   curl "http://localhost/api/core-ppi"
   ```

4. **Check date range**:
   ```sql
   SELECT MIN(release_date), MAX(release_date) FROM core_ppi_data;
   ```

### Invalid Date Format Error

**Error**: `start_date must be in YYYY-MM-DD format`

**Solutions**:
1. **Use correct date format**:
   ```bash
   # Correct
   curl "http://localhost/api/core-ppi?start_date=2024-01-15"
   
   # Incorrect
   curl "http://localhost/api/core-ppi?start_date=01/15/2024"
   ```

2. **Generate dates programmatically**:
   ```bash
   START_DATE=$(date -d "30 days ago" +%Y-%m-%d)
   curl "http://localhost/api/core-ppi?start_date=$START_DATE"
   ```

## CSV Import Issues

### File Not Found

**Error**: `CSV file not found: data/file.csv`

**Solutions**:
1. **Check file path and permissions**:
   ```bash
   ls -la data/file.csv
   ```

2. **Use absolute path**:
   ```bash
   php backend/api/scripts/csv_backfill.php --file=/full/path/to/file.csv --type=ppi
   ```

3. **Check current directory**:
   ```bash
   pwd
   ls -la
   ```

### CSV Format Issues

**Error**: `No valid release date found in row`

**Solutions**:
1. **Use dry run to preview**:
   ```bash
   php backend/api/scripts/csv_backfill.php --file=data.csv --type=ppi --dry-run --verbose
   ```

2. **Check CSV headers**:
   ```bash
   head -1 data.csv
   ```

3. **Specify delimiter if different**:
   ```bash
   php backend/api/scripts/csv_backfill.php --file=data.csv --type=ppi --delimiter=";"
   ```

4. **Handle files without headers**:
   ```bash
   php backend/api/scripts/csv_backfill.php --file=data.csv --type=ppi --no-header
   ```

### Encoding Issues

**Error**: Garbled characters in imported data

**Solutions**:
1. **Check file encoding**:
   ```bash
   file -i data.csv
   ```

2. **Specify encoding**:
   ```bash
   php backend/api/scripts/csv_backfill.php --file=data.csv --type=ppi --encoding=ISO-8859-1
   ```

3. **Convert file encoding**:
   ```bash
   iconv -f ISO-8859-1 -t UTF-8 data.csv > data_utf8.csv
   ```

## PHP Issues

### Missing Extensions

**Error**: `PDO MySQL extension not found`

**Solutions**:

**Ubuntu/Debian**:
```bash
sudo apt-get update
sudo apt-get install php-mysql php-curl php-dom php-json
```

**CentOS/RHEL**:
```bash
sudo yum install php-mysql php-curl php-dom php-json
# or
sudo dnf install php-mysql php-curl php-dom php-json
```

**Windows (XAMPP)**:
- Edit `php.ini`
- Uncomment: `extension=pdo_mysql`, `extension=curl`, `extension=dom`
- Restart Apache

### Memory Limit Exceeded

**Error**: `Fatal error: Allowed memory size exhausted`

**Solutions**:
1. **Increase PHP memory limit**:
   ```ini
   ; In php.ini
   memory_limit = 256M
   ```

2. **Set memory limit in script**:
   ```php
   ini_set('memory_limit', '256M');
   ```

3. **Use smaller batch sizes for CSV import**:
   ```bash
   php backend/api/scripts/csv_backfill.php --file=data.csv --type=ppi --batch-size=50
   ```

### Execution Time Limit

**Error**: `Maximum execution time exceeded`

**Solutions**:
1. **Increase execution time limit**:
   ```ini
   ; In php.ini
   max_execution_time = 300
   ```

2. **Set time limit in script**:
   ```php
   set_time_limit(300);
   ```

3. **Run scripts from command line** (no time limit):
   ```bash
   php backend/api/scripts/scrape_and_store.php
   ```

## Permission Issues

### File Permission Denied

**Error**: `Permission denied accessing .env file`

**Solutions**:
1. **Set correct file permissions**:
   ```bash
   chmod 644 .env
   chmod 755 backend/api/scripts/*.php
   ```

2. **Set correct ownership**:
   ```bash
   # For Apache
   sudo chown www-data:www-data .env
   
   # For Nginx
   sudo chown nginx:nginx .env
   ```

3. **Check directory permissions**:
   ```bash
   ls -la backend/
   chmod 755 backend/
   ```

### Script Not Executable

**Error**: `Permission denied` when running scripts

**Solutions**:
1. **Make scripts executable**:
   ```bash
   chmod +x backend/api/scripts/*.php
   ```

2. **Run with PHP explicitly**:
   ```bash
   php backend/api/scripts/scrape_and_store.php
   ```

## Performance Issues

### Slow API Response

**Symptoms**: API endpoints taking too long to respond

**Solutions**:
1. **Check database indexes**:
   ```sql
   SHOW INDEX FROM core_ppi_data;
   SHOW INDEX FROM core_cpi_data;
   ```

2. **Add missing indexes**:
   ```sql
   CREATE INDEX idx_release_date ON core_ppi_data(release_date);
   CREATE INDEX idx_type ON core_ppi_data(type);
   ```

3. **Use pagination**:
   ```bash
   curl "http://localhost/api/core-ppi?limit=50&offset=0"
   ```

4. **Optimize MySQL configuration**:
   ```ini
   # In my.cnf
   innodb_buffer_pool_size = 256M
   query_cache_size = 64M
   ```

### High Memory Usage

**Symptoms**: Scripts consuming too much memory

**Solutions**:
1. **Use smaller batch sizes**:
   ```bash
   php backend/api/scripts/csv_backfill.php --batch-size=25
   ```

2. **Process data in chunks**:
   ```php
   // In custom scripts
   $limit = 100;
   $offset = 0;
   while ($data = $repository->findAll($limit, $offset)) {
       // Process data
       $offset += $limit;
   }
   ```

## Debugging Commands

### System Information
```bash
# PHP version and extensions
php -v
php -m | grep -E "(pdo_mysql|curl|dom|json)"

# MySQL version and status
mysql --version
mysql -e "SELECT VERSION();"

# Disk space
df -h

# Memory usage
free -h
```

### Test Scripts
```bash
# Test database connection
php backend/example/test_db_connection.php

# Test scraper functionality
php backend/example/test_scraper.php

# Test repositories
php backend/example/test_repositories.php

# Debug scraper output
php backend/example/debug_scraper.php
```

### Log Files
```bash
# PHP error log
tail -f /var/log/php_errors.log

# Apache error log
tail -f /var/log/apache2/error.log

# Nginx error log
tail -f /var/log/nginx/error.log

# MySQL error log
tail -f /var/log/mysql/error.log
```

### API Testing
```bash
# Health checks
curl -v http://localhost/api/health
curl -v http://localhost/api/db/health

# Data endpoints
curl -v "http://localhost/api/core-ppi?limit=1"
curl -v "http://localhost/api/core-cpi?limit=1"

# Test with different parameters
curl -v "http://localhost/api/core-ppi?start_date=2024-01-01&limit=5"
```

## Getting Help

If you're still experiencing issues:

1. **Check the logs** for detailed error messages
2. **Run test scripts** to isolate the problem
3. **Use verbose mode** for scripts to get detailed output
4. **Test individual components** (database, scraper, API) separately
5. **Review configuration files** for typos or incorrect values

## Common Configuration Checklist

- [ ] `.env` file exists and has correct database credentials
- [ ] Database exists and is accessible
- [ ] Required PHP extensions are installed
- [ ] Database tables are created
- [ ] File permissions are set correctly
- [ ] Web server configuration includes URL rewriting
- [ ] Firewall allows necessary connections
- [ ] Internet connection is available for scraping
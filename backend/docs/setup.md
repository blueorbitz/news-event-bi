# Setup Guide

This guide explains how to set up and configure the Economic Data Backend system.

## Prerequisites

### System Requirements
1. **PHP 7.4+** with required extensions:
   - PDO MySQL extension
   - cURL extension
   - DOM extension
   - JSON extension
2. **MySQL 5.7+** or **MariaDB 10.2+**
3. **Web server** (Apache, Nginx, or PHP built-in server for development)

### Verify PHP Extensions
```bash
php -m | grep -E "(pdo_mysql|curl|dom|json)"
```

## Installation

### 1. Environment Configuration

Copy the example environment file and configure your settings:

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your configuration:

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
SCRAPER_TIMEOUT=30
SCRAPER_RETRY_ATTEMPTS=3
```

### 2. Database Setup

#### Create Database
```sql
CREATE DATABASE economic_data CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### Create Database User (Optional)
```sql
CREATE USER 'economic_user'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON economic_data.* TO 'economic_user'@'localhost';
FLUSH PRIVILEGES;
```

#### Initialize Tables
```bash
php api/database/init.php
```

Available setup commands:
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

### 3. Verify Installation

#### Test Database Connection
```bash
php example/test_db_connection.php
```

Expected output:
```
Testing database connection...
✓ Database connection successful
✓ Database: economic_data
✓ Connection time: 0.002s
✓ Tables exist: core_ppi_data, core_cpi_data
```

#### Test Web Server
```bash
# Start PHP development server
php -S localhost:8000 index.php

# Test in another terminal
curl http://localhost:8000/api/health
```

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "OK",
    "server_time": "2024-01-15 14:30:00",
    "php_version": "8.1.0"
  },
  "message": "Backend is running successfully"
}
```

#### Test Database API
```bash
curl http://localhost:8000/api/db/health
```

## Configuration Details

### Database Configuration

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `DB_HOST` | Database server hostname | `localhost` | `localhost` |
| `DB_PORT` | Database server port | `3306` | `3306` |
| `DB_NAME` | Database name | `economic_data` | `economic_data` |
| `DB_USER` | Database username | - | `economic_user` |
| `DB_PASS` | Database password | - | `secure_password` |
| `DB_CHARSET` | Database character set | `utf8mb4` | `utf8mb4` |

### Application Configuration

| Variable | Description | Values | Default |
|----------|-------------|--------|---------|
| `APP_ENV` | Application environment | `development`, `production` | `development` |
| `LOG_LEVEL` | Logging level | `debug`, `info`, `warning`, `error` | `debug` |

### Scraper Configuration

| Variable | Description | Default | Notes |
|----------|-------------|---------|-------|
| `SCRAPER_USER_AGENT` | HTTP User-Agent string | `EconomicDataBot/1.0` | Identifies your scraper |
| `SCRAPER_DELAY_MS` | Delay between requests (ms) | `1000` | Be respectful to target sites |
| `SCRAPER_TIMEOUT` | Request timeout (seconds) | `30` | Prevent hanging requests |
| `SCRAPER_RETRY_ATTEMPTS` | Number of retry attempts | `3` | Handle temporary failures |

## Database Schema

### Tables Created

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
    INDEX idx_type (type),
    UNIQUE KEY unique_release (type, release_date, time)
);
```

#### core_cpi_data
Same structure as `core_ppi_data` table.

### Indexes and Constraints

- **Primary Key**: `id` (auto-increment)
- **Date Index**: `idx_release_date` for efficient date range queries
- **Type Index**: `idx_type` for filtering by data type
- **Unique Constraint**: `unique_release` prevents duplicate records

## Security Configuration

### File Permissions
```bash
# Set appropriate permissions
chmod 644 .env
chmod 755 api/scripts/*.php
chmod 755 example/*.php

# Protect sensitive files
chmod 600 .env
```

### Web Server Configuration

#### Apache (.htaccess)
```apache
# Deny access to sensitive files
<Files ".env">
    Require all denied
</Files>

<Files "*.md">
    Require all denied
</Files>

# Enable URL rewriting
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^api/(.*)$ router.php [QSA,L]
```

#### Nginx
```nginx
location ~ /\.(env|md)$ {
    deny all;
    return 404;
}

location /api/ {
    try_files $uri $uri/ /router.php?$query_string;
}
```

## Development Setup

### PHP Built-in Server
```bash
# Start development server
php -S localhost:8000 router.php

# With custom host/port
php -S 0.0.0.0:8080 router.php
```

### Debug Mode
Enable debug mode in `.env`:
```env
APP_ENV=development
LOG_LEVEL=debug
```

### Test Data
Load sample data for backfilling old data:
```bash
# Import sample CSV data
php api/scripts/csv_backfill.php --file=backfill-data/core-ppi.csv --type=ppi
php api/scripts/csv_backfill.php --file=backfill-data/core-cpi.csv --type=cpi

# Or scrape fresh data
php api/scripts/scrape_and_store.php --type=all --verbose
```

## Production Setup

### Environment Configuration
```env
APP_ENV=production
LOG_LEVEL=warning
```

### Security Hardening
1. **Remove example files** from production
2. **Set restrictive file permissions**
3. **Use HTTPS** for API endpoints
4. **Configure firewall** to restrict database access
5. **Regular security updates** for PHP and MySQL

### Performance Optimization
1. **Enable OPcache** for PHP
2. **Configure MySQL** for optimal performance
3. **Use connection pooling** if available
4. **Monitor resource usage**

### Backup Strategy
```bash
# Database backup
mysqldump -u username -p economic_data > backup_$(date +%Y%m%d).sql

# Automated backup script
#!/bin/bash
BACKUP_DIR="/path/to/backups"
DATE=$(date +%Y%m%d_%H%M%S)
mysqldump -u username -p economic_data > "$BACKUP_DIR/economic_data_$DATE.sql"
gzip "$BACKUP_DIR/economic_data_$DATE.sql"
```

## Troubleshooting

### Common Issues

#### Database Connection Failed
```
Error: Database connection failed: Access denied
```
**Solutions**:
- Verify database credentials in `.env`
- Check if MySQL server is running
- Ensure database user has proper permissions

#### Missing PHP Extensions
```
Error: PDO MySQL extension not found
```
**Solutions**:
```bash
# Ubuntu/Debian
sudo apt-get install php-mysql php-curl php-dom

# CentOS/RHEL
sudo yum install php-mysql php-curl php-dom

# Or using package manager
sudo dnf install php-mysql php-curl php-dom
```

#### Permission Denied
```
Error: Permission denied accessing .env file
```
**Solutions**:
```bash
chmod 644 .env
chown www-data:www-data .env  # For Apache
```

#### Tables Don't Exist
```
Error: Table 'economic_data.core_ppi_data' doesn't exist
```
**Solutions**:
```bash
php api/database/setup.php init
```

### Verification Commands

```bash
# Check PHP configuration
php -i | grep -E "(pdo_mysql|curl|dom)"

# Test database connection
mysql -u username -p -e "USE economic_data; SHOW TABLES;"

# Check file permissions
ls -la .env
ls -la api/scripts/

# Test API endpoints
curl -v http://localhost:8000/api/health
curl -v http://localhost:8000/api/db/health
```

## Next Steps

After successful setup:
1. **Read the [Execution Guide](execution.md)** to start collecting data
2. **Review the [API Reference](api.md)** for integration
3. **Set up automation** using the scripts documentation
4. **Configure monitoring** and alerting for production use

## Support

For additional help:
- Check the [Troubleshooting Guide](troubleshooting.md)
- Review example files in the `example/` directory
- Test with the provided sample data files
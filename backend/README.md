# Economic Data Backend

A PHP-based system for scraping, storing, and serving Core PPI and Core CPI economic data.

## Documentation

All documentation has been centralized in the `docs/` directory:

📚 **[Complete Documentation](docs/README.md)** - Start here for full system overview

### Quick Links

- **[Setup Guide](docs/setup.md)** - Installation and configuration
- **[Execution Guide](docs/execution.md)** - Running scrapers and using APIs
- **[API Reference](docs/api.md)** - REST API endpoints and examples
- **[CSV Import](docs/csv-import.md)** - Importing historical data
- **[Troubleshooting](docs/troubleshooting.md)** - Common issues and solutions

### Component Documentation

- **[Database](docs/database.md)** - Schema and management
- **[Repositories](docs/repositories.md)** - Data access layer
- **[Services](docs/services.md)** - Business logic services
- **[Scripts](docs/scripts.md)** - Command-line tools

## Quick Start

1. **Setup**: Configure database and environment
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   php api/database/setup.php
   ```

2. **Test**: Verify installation
   ```bash
   php example/test_db_connection.php
   curl http://localhost/api/health
   ```

3. **Collect Data**: Run the scraper
   ```bash
   php api/scripts/scrape_and_store.php --verbose
   ```

4. **Access Data**: Use the API
   ```bash
   curl "http://localhost/api/core-ppi?limit=5"
   ```

## System Overview

- **Data Sources**: Scrapes from investing.com economic calendar
- **Storage**: MySQL database with validation and duplicate handling
- **API**: RESTful endpoints with filtering and pagination
- **Import**: CSV import for historical data
- **Automation**: Command-line scripts for scheduled execution

## Architecture

```
backend/
├── api/                # Core application
│   ├── config/         # Configuration management
│   ├── controllers/    # API controllers
│   ├── database/       # Database setup and management
│   ├── models/         # Data models and validation
│   ├── repositories/   # Data access layer
│   ├── routes/         # API route definitions
│   ├── scripts/        # Command-line tools
│   └── services/       # Business logic
├── docs/               # Centralized documentation
├── example/            # Example and test scripts
└── backfill-data/      # Sample CSV files
```

## Features

- ✅ **Web Scraping**: Automated data collection from investing.com
- ✅ **Data Validation**: Comprehensive validation and sanitization
- ✅ **Duplicate Handling**: Configurable strategies (skip, update, error)
- ✅ **REST API**: JSON endpoints with filtering and pagination
- ✅ **CSV Import**: Bulk import of historical data
- ✅ **Error Handling**: Detailed error reporting and logging
- ✅ **Health Checks**: System status monitoring
- ✅ **Command-Line Tools**: Scripts for automation

## Support

- **Documentation**: See [docs/](docs/) directory for comprehensive guides
- **Examples**: Check [example/](example/) directory for usage examples
- **Issues**: Review [troubleshooting guide](docs/troubleshooting.md) for common problems
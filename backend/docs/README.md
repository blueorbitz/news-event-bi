# Economic Data Backend Documentation

This directory contains comprehensive documentation for the Economic Data Backend system.

## Documentation Structure

### Core Guides
- **[Setup Guide](setup.md)** - Database setup, configuration, and initial installation
- **[Execution Guide](execution.md)** - Running scrapers, using API endpoints, and automation
- **[API Reference](api.md)** - Complete REST API documentation with examples

### Component Documentation
- **[Database](database.md)** - Database schema, queries, and management
- **[Repositories](repositories.md)** - Data access layer and repository pattern
- **[Services](services.md)** - Business logic and data processing services
- **[Scripts](scripts.md)** - Command-line tools and automation scripts

### Specialized Guides
- **[CSV Import](csv-import.md)** - Importing historical data from CSV files
- **[Web Scraping](scraping.md)** - Data collection from external sources
- **[Troubleshooting](troubleshooting.md)** - Common issues and solutions

## Quick Start

1. **Setup**: Follow the [Setup Guide](setup.md) to configure your environment
2. **Test**: Verify your setup with the health check endpoints
3. **Run**: Use the [Execution Guide](execution.md) to start collecting data
4. **Integrate**: Reference the [API Guide](api.md) for data access

## System Overview

The Economic Data Backend is a PHP-based system that:
- Scrapes Core PPI and Core CPI data from investing.com
- Stores data in MySQL database with validation and duplicate handling
- Provides REST API endpoints for data access
- Supports CSV import for historical data
- Includes comprehensive error handling and logging

## Architecture

```
backend/
├── api/
│   ├── config/         # Configuration management
│   ├── controllers/    # API request handlers
│   ├── database/       # Database connection and setup
│   ├── middleware/     # Request/response middleware
│   ├── models/         # Data models and validation
│   ├── repositories/   # Data access layer
│   ├── routes/         # API route definitions
│   ├── scripts/        # Command-line tools
│   ├── services/       # Business logic services
│   └── tests/          # Test files
├── docs/               # Documentation (this directory)
├── example/            # Example and test scripts
└── backfill-data/      # Sample CSV data files
```

## Key Features

### Data Collection
- **Web Scraping**: Automated data collection from investing.com
- **CSV Import**: Bulk import of historical data
- **Validation**: Comprehensive data validation and sanitization
- **Duplicate Handling**: Configurable strategies for handling duplicate records

### Data Access
- **REST API**: JSON-based API with filtering and pagination
- **Repository Pattern**: Clean data access abstraction
- **Query Optimization**: Indexed database queries for performance

### Operations
- **Command-Line Tools**: Scripts for automation and maintenance
- **Error Handling**: Comprehensive error tracking and reporting
- **Logging**: Detailed logging for debugging and monitoring
- **Health Checks**: System status and connectivity verification

## Support

For detailed information on specific topics, refer to the individual documentation files listed above. Each guide includes:
- Step-by-step instructions
- Code examples
- Troubleshooting tips
- Best practices

## Contributing

When updating the system:
1. Update relevant documentation files
2. Include examples for new features
3. Update API documentation for endpoint changes
4. Add troubleshooting entries for common issues
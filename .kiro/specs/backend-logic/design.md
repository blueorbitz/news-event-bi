# Design Document

## Overview

This backend enhancement will add economic data collection and storage capabilities to the existing PHP application. The system will scrape Core PPI and Core CPI data from investing.com, store it in MySQL database tables, and provide RESTful API endpoints for data retrieval with date range filtering.

## Architecture

```mermaid
graph TB
    subgraph "Data Sources"
        PPI[Core PPI<br/>investing.com/economic-calendar/core-ppi-735]
        CPI[Core CPI<br/>investing.com/economic-calendar/core-cpi-736]
    end
    
    subgraph "Backend Components"
        Scraper[Web Scraper]
        DB[MySQL Database]
        API[REST API Endpoints]
    end
    
    subgraph "Database Tables"
        PPITable[core_ppi_data]
        CPITable[core_cpi_data]
    end
    
    subgraph "API Endpoints"
        PPIEndpoint[GET /api/core-ppi]
        CPIEndpoint[GET /api/core-cpi]
    end
    
    PPI --> Scraper
    CPI --> Scraper
    Scraper --> PPITable
    Scraper --> CPITable
    PPITable --> DB
    CPITable --> DB
    DB --> API
    API --> PPIEndpoint
    API --> CPIEndpoint
```

## Components and Interfaces

### Database Layer

#### MySQL Connection Manager
- **Purpose**: Handle database connections using PDO with proper error handling
- **Configuration**: Load database credentials from environment variables
- **Connection Pooling**: Reuse connections efficiently
- **Error Handling**: Graceful failure handling with detailed logging

#### Database Schema
```sql
-- Core PPI Data Table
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

-- Core CPI Data Table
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

### Web Scraping Layer

#### HTML Parser
- **Library**: Use PHP's DOMDocument and DOMXPath for HTML parsing
- **Target Elements**: Identify table rows and data cells containing economic indicators
- **Data Extraction**: Parse text content and convert to appropriate data types
- **Error Handling**: Handle missing elements and malformed HTML gracefully

#### Data Scraper Class
```php
class EconomicDataScraper {
    private $pdo;
    
    public function scrapeCoreData($url, $dataType);
    private function parseHtmlTable($html);
    private function extractDataFromRow($row);
    private function storeData($data, $table);
    private function validateData($data);
}
```

### API Layer

#### Endpoint Structure
- **Base Path**: `/api/`
- **Core PPI Endpoint**: `GET /api/core-ppi`
- **Core CPI Endpoint**: `GET /api/core-cpi`
- **Query Parameters**: 
  - `start_date` (YYYY-MM-DD format)
  - `end_date` (YYYY-MM-DD format)
  - `limit` (optional, default 100)
  - `offset` (optional, default 0)

#### Response Format
```json
{
    "success": true,
    "data": [
        {
            "id": 1,
            "type": "Core PPI",
            "release_date": "2024-01-15",
            "time": "13:30:00",
            "actual": 2.5,
            "forecast": 2.3,
            "previous": 2.1,
            "created_at": "2024-01-15T13:35:00Z",
            "updated_at": "2024-01-15T13:35:00Z"
        }
    ],
    "meta": {
        "total_records": 150,
        "returned_records": 1,
        "start_date": "2024-01-01",
        "end_date": "2024-01-31"
    },
    "timestamp": "2024-01-15T14:00:00Z"
}
```

## Data Models

### Economic Data Model
```php
class EconomicData {
    public $id;
    public $type;           // "Core PPI" or "Core CPI"
    public $releaseDate;    // Date object
    public $time;           // Time object
    public $actual;         // Float or null
    public $forecast;       // Float or null
    public $previous;       // Float or null
    public $createdAt;      // DateTime object
    public $updatedAt;      // DateTime object
    
    public function validate();
    public function toArray();
    public static function fromArray($data);
}
```

### Database Repository Pattern
```php
interface EconomicDataRepositoryInterface {
    public function findByDateRange($startDate, $endDate, $limit, $offset);
    public function findAll($limit, $offset);
    public function create($data);
    public function update($id, $data);
    public function delete($id);
    public function exists($releaseDate, $type);
}

class CorePPIRepository implements EconomicDataRepositoryInterface;
class CoreCPIRepository implements EconomicDataRepositoryInterface;
```

## Error Handling

### Database Errors
- **Connection Failures**: Log error details, return 503 Service Unavailable
- **Query Errors**: Log SQL errors, return 500 Internal Server Error
- **Constraint Violations**: Return 400 Bad Request with validation details

### Scraping Errors
- **Network Failures**: Log connection issues, retry with exponential backoff
- **HTML Parsing Errors**: Log parsing failures, continue with available data
- **Data Validation Errors**: Log invalid data, skip problematic records

### API Errors
- **Invalid Date Formats**: Return 400 Bad Request with format requirements
- **Missing Parameters**: Return 400 Bad Request with parameter details
- **Database Unavailable**: Return 503 Service Unavailable
- **No Data Found**: Return 200 OK with empty data array

## Testing Strategy

### Unit Testing
- **Database Operations**: Test CRUD operations with mock data
- **Data Validation**: Test input validation and sanitization
- **HTML Parsing**: Test with sample HTML fixtures
- **API Endpoints**: Test response formats and error conditions

### Integration Testing
- **Database Integration**: Test with actual MySQL database
- **Web Scraping**: Test with cached HTML responses (avoid hitting live sites)
- **End-to-End API**: Test complete request/response cycles

### Manual Testing
- **Live Scraping**: Periodically test against actual investing.com pages
- **API Testing**: Use Postman or curl to test endpoints
- **Database Inspection**: Verify data integrity and relationships

## Configuration Management

### Environment Variables
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=economic_data
DB_USER=webapp_user
DB_PASS=secure_password

# Application Configuration
APP_ENV=development
LOG_LEVEL=debug
SCRAPER_USER_AGENT=EconomicDataBot/1.0
SCRAPER_DELAY_MS=1000
```

### Configuration Class
```php
class Config {
    private static $config = [];
    
    public static function load();
    public static function get($key, $default = null);
    public static function getDatabaseConfig();
    public static function getScraperConfig();
}
```

## Security Considerations

### Database Security
- Use prepared statements for all queries
- Implement proper input validation and sanitization
- Use least-privilege database user accounts
- Enable MySQL query logging for audit trails

### Web Scraping Ethics
- Implement respectful scraping with delays between requests
- Use appropriate User-Agent headers
- Handle rate limiting and blocking gracefully
- Cache scraped data to minimize requests

### API Security
- Implement basic rate limiting
- Validate all input parameters
- Sanitize output data
- Use HTTPS in production environments

## Performance Optimization

### Database Optimization
- Index frequently queried columns (release_date, type)
- Use appropriate data types for storage efficiency
- Implement connection pooling
- Consider read replicas for high-traffic scenarios

### Caching Strategy
- Cache scraped data for short periods to reduce scraping frequency
- Implement API response caching for common queries
- Use database query result caching where appropriate

### Scraping Optimization
- Implement incremental scraping (only new data)
- Use parallel processing for multiple data sources
- Implement smart retry logic with exponential backoff
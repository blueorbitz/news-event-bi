# API Reference

Complete documentation for the Economic Data Backend REST API endpoints.

## Base URL

```
http://your-domain/api/
```

## Response Format

All API responses follow this consistent structure:

```json
{
  "success": boolean,
  "data": object|array,
  "meta": object,
  "message": string,
  "timestamp": string
}
```

## Authentication

Currently, the API does not require authentication. For production use, consider implementing:
- API key authentication
- JWT tokens
- Rate limiting

## Endpoints

### Health Check

#### GET /api/health

Check if the API server is running and responsive.

**Parameters**: None

**Response**:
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

**Example**:
```bash
curl http://localhost/api/health
```

### Database Health Check

#### GET /api/db/health

Check database connectivity and status.

**Parameters**: None

**Response**:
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

**Error Response**:
```json
{
  "success": false,
  "error": "Database connection failed: Access denied",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

**Example**:
```bash
curl http://localhost/api/db/health
```

### Core PPI Data

#### GET /api/core-ppi

Retrieve Core Producer Price Index (PPI) data with optional filtering and pagination.

**Query Parameters**:

| Parameter | Type | Description | Default | Example |
|-----------|------|-------------|---------|---------|
| `start_date` | string | Start date (YYYY-MM-DD) | - | `2024-01-01` |
| `end_date` | string | End date (YYYY-MM-DD) | - | `2024-01-31` |
| `limit` | integer | Records to return (1-1000) | 100 | `50` |
| `offset` | integer | Records to skip | 0 | `20` |

**Response**:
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

**Examples**:

```bash
# Get all Core PPI data
curl "http://localhost/api/core-ppi"

# Get data for specific date range
curl "http://localhost/api/core-ppi?start_date=2024-01-01&end_date=2024-01-31"

# Get limited results with pagination
curl "http://localhost/api/core-ppi?limit=10&offset=20"

# Get recent data (last 30 days)
START_DATE=$(date -d "30 days ago" +%Y-%m-%d)
curl "http://localhost/api/core-ppi?start_date=$START_DATE"
```

### Core CPI Data

#### GET /api/core-cpi

Retrieve Core Consumer Price Index (CPI) data with optional filtering and pagination.

**Query Parameters**: Same as Core PPI endpoint

**Response**: Same format as Core PPI endpoint, but with `"type": "Core CPI"`

**Examples**:

```bash
# Get all Core CPI data
curl "http://localhost/api/core-cpi"

# Get data for specific date range
curl "http://localhost/api/core-cpi?start_date=2024-01-01&end_date=2024-01-31"

# Get limited results
curl "http://localhost/api/core-cpi?limit=5"
```

## Error Handling

### HTTP Status Codes

- **200 OK**: Request successful
- **400 Bad Request**: Invalid parameters or request format
- **404 Not Found**: Endpoint not found
- **500 Internal Server Error**: Server error
- **503 Service Unavailable**: Database connection failed

### Error Response Format

```json
{
  "success": false,
  "error": "Error message describing what went wrong",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

### Common Errors

#### 400 Bad Request

**Invalid Date Format**:
```json
{
  "success": false,
  "error": "start_date must be in YYYY-MM-DD format",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

**Invalid Limit**:
```json
{
  "success": false,
  "error": "Limit must be between 1 and 1000",
  "timestamp": "2024-01-15T14:30:00Z"
}
```

**Invalid Offset**:
```json
{
  "success": false,
  "error": "Offset must be non-negative",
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

## Data Fields

### Economic Data Record

| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `id` | integer | Unique record identifier | `123` |
| `type` | string | Economic indicator type | `"Core PPI"` |
| `release_date` | string | Date of data release (YYYY-MM-DD) | `"2024-01-15"` |
| `time` | string | Time of release (HH:MM:SS) | `"08:30:00"` |
| `actual` | number | Actual reported value | `2.5` |
| `forecast` | number | Forecasted value | `2.3` |
| `previous` | number | Previous period value | `2.1` |
| `created_at` | string | Record creation timestamp | `"2024-01-15T09:00:00Z"` |
| `updated_at` | string | Record update timestamp | `"2024-01-15T09:00:00Z"` |

### Metadata Object

| Field | Type | Description |
|-------|------|-------------|
| `total_records` | integer | Total records matching query |
| `returned_records` | integer | Number of records in response |
| `limit` | integer | Requested limit parameter |
| `offset` | integer | Requested offset parameter |
| `start_date` | string | Applied start date filter |
| `end_date` | string | Applied end date filter |

## Integration Examples

### PHP Integration

```php
<?php
function fetchEconomicData($type, $startDate = null, $endDate = null, $limit = 100) {
    $url = "http://localhost/api/core-{$type}";
    $params = ['limit' => $limit];
    
    if ($startDate) $params['start_date'] = $startDate;
    if ($endDate) $params['end_date'] = $endDate;
    
    $queryString = http_build_query($params);
    $response = file_get_contents("{$url}?{$queryString}");
    
    return json_decode($response, true);
}

// Usage
$ppiData = fetchEconomicData('ppi', '2024-01-01', '2024-01-31');
if ($ppiData['success']) {
    foreach ($ppiData['data'] as $record) {
        echo "PPI on {$record['release_date']}: {$record['actual']}%\n";
    }
}
?>
```

### JavaScript Integration

```javascript
class EconomicDataAPI {
    constructor(baseUrl = '/api') {
        this.baseUrl = baseUrl;
    }
    
    async fetchData(type, options = {}) {
        const params = new URLSearchParams();
        
        if (options.startDate) params.append('start_date', options.startDate);
        if (options.endDate) params.append('end_date', options.endDate);
        if (options.limit) params.append('limit', options.limit);
        if (options.offset) params.append('offset', options.offset);
        
        const url = `${this.baseUrl}/core-${type}?${params}`;
        
        try {
            const response = await fetch(url);
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }
    
    async getLatestPPI() {
        const data = await this.fetchData('ppi', { limit: 1 });
        return data.data[0] || null;
    }
    
    async getCPIRange(startDate, endDate) {
        return this.fetchData('cpi', { startDate, endDate });
    }
}

// Usage
const api = new EconomicDataAPI();

api.getLatestPPI().then(latest => {
    if (latest) {
        console.log(`Latest PPI: ${latest.actual}% on ${latest.release_date}`);
    }
});

api.getCPIRange('2024-01-01', '2024-01-31').then(result => {
    console.log(`Found ${result.data.length} CPI records`);
});
```

### Python Integration

```python
import requests
from datetime import datetime, timedelta
from typing import Optional, Dict, List

class EconomicDataAPI:
    def __init__(self, base_url: str = "http://localhost/api"):
        self.base_url = base_url
    
    def fetch_data(self, data_type: str, start_date: Optional[str] = None, 
                   end_date: Optional[str] = None, limit: int = 100, 
                   offset: int = 0) -> Dict:
        """Fetch economic data from the API"""
        url = f"{self.base_url}/core-{data_type}"
        params = {'limit': limit, 'offset': offset}
        
        if start_date:
            params['start_date'] = start_date
        if end_date:
            params['end_date'] = end_date
        
        response = requests.get(url, params=params)
        response.raise_for_status()
        
        data = response.json()
        if not data['success']:
            raise Exception(data.get('error', 'API request failed'))
        
        return data
    
    def get_recent_data(self, data_type: str, days_back: int = 30) -> List[Dict]:
        """Get recent data for the specified number of days"""
        start_date = (datetime.now() - timedelta(days=days_back)).strftime('%Y-%m-%d')
        result = self.fetch_data(data_type, start_date=start_date)
        return result['data']
    
    def get_latest(self, data_type: str) -> Optional[Dict]:
        """Get the most recent record"""
        result = self.fetch_data(data_type, limit=1)
        return result['data'][0] if result['data'] else None

# Usage
api = EconomicDataAPI()

# Get latest PPI data
latest_ppi = api.get_latest('ppi')
if latest_ppi:
    print(f"Latest PPI: {latest_ppi['actual']}% on {latest_ppi['release_date']}")

# Get CPI data for last 60 days
recent_cpi = api.get_recent_data('cpi', days_back=60)
print(f"Found {len(recent_cpi)} CPI records in the last 60 days")

# Get data for specific date range
jan_data = api.fetch_data('ppi', start_date='2024-01-01', end_date='2024-01-31')
print(f"January PPI records: {jan_data['meta']['returned_records']}")
```

### cURL Examples

```bash
# Basic health check
curl -X GET "http://localhost/api/health"

# Get all PPI data
curl -X GET "http://localhost/api/core-ppi"

# Get CPI data with date range
curl -X GET "http://localhost/api/core-cpi?start_date=2024-01-01&end_date=2024-01-31"

# Get paginated results
curl -X GET "http://localhost/api/core-ppi?limit=10&offset=20"

# Get recent data (last 7 days)
WEEK_AGO=$(date -d "7 days ago" +%Y-%m-%d)
curl -X GET "http://localhost/api/core-cpi?start_date=$WEEK_AGO"

# Pretty print JSON response
curl -X GET "http://localhost/api/core-ppi?limit=1" | python -m json.tool
```

## Rate Limiting

Currently, no rate limiting is implemented. For production use, consider:

- Implementing rate limiting middleware
- Setting appropriate limits (e.g., 100 requests per minute)
- Returning `429 Too Many Requests` status for exceeded limits
- Including rate limit headers in responses

## Caching

Consider implementing caching for better performance:

- **Response Caching**: Cache API responses for a short period
- **Database Query Caching**: Cache frequently accessed data
- **CDN**: Use a CDN for static API documentation

## Monitoring

For production deployment, implement:

- **API Metrics**: Track request counts, response times, error rates
- **Health Monitoring**: Regular health check monitoring
- **Alerting**: Alerts for API downtime or high error rates
- **Logging**: Comprehensive request/response logging

## Security Considerations

- **Input Validation**: All parameters are validated
- **SQL Injection Prevention**: Uses prepared statements
- **Error Information**: Error messages don't expose sensitive data
- **HTTPS**: Use HTTPS in production
- **CORS**: Configure CORS headers appropriately
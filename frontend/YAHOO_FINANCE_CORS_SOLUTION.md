# Yahoo Finance CORS and Ad-Blocker Solution

## The Problem

When making direct API calls to Yahoo Finance from a browser application, you may encounter:

1. **CORS (Cross-Origin Resource Sharing) errors** - Yahoo Finance doesn't allow direct browser requests
2. **Ad-blocker blocking** - Browser extensions block requests to Yahoo Finance domains
3. **`net::ERR_BLOCKED_BY_CLIENT` errors** - Browser security features blocking the requests

## Current Solution: Mock Service

For development and testing, we've implemented a **Mock Yahoo Finance Service** that:

- ✅ Provides realistic stock data without network calls
- ✅ Simulates search functionality with popular stocks
- ✅ Includes proper error handling and loading states
- ✅ Works identically to the real service interface
- ✅ Avoids all CORS and ad-blocker issues

### Available Mock Data

The mock service includes data for these popular stocks:
- **Tech**: AAPL, MSFT, GOOGL, AMZN, TSLA, META, NVDA, NFLX, AMD, INTC
- **Finance**: JPM, BAC, V
- **Other**: WMT, JNJ

## Production Solutions

For production deployment, you have several options:

### Option 1: Backend Proxy (Recommended)

Create a backend API that proxies requests to Yahoo Finance:

```javascript
// Express.js example
app.get('/api/yahoo/search', async (req, res) => {
  const { q } = req.query;
  
  try {
    const response = await fetch(
      `https://query2.finance.yahoo.com/v1/finance/search?q=${q}&quotesCount=10`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; YourApp/1.0)',
        }
      }
    );
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch data' });
  }
});
```

### Option 2: Serverless Functions

Use Vercel, Netlify, or AWS Lambda functions:

```javascript
// Vercel API route: /api/yahoo-search.js
export default async function handler(req, res) {
  const { q } = req.query;
  
  const response = await fetch(
    `https://query2.finance.yahoo.com/v1/finance/search?q=${q}`,
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; YourApp/1.0)',
      }
    }
  );
  
  const data = await response.json();
  res.json(data);
}
```

### Option 3: Alternative APIs

Consider using APIs designed for browser usage:
- **Alpha Vantage** - Free tier available, CORS-enabled
- **IEX Cloud** - Financial data API with CORS support
- **Finnhub** - Real-time stock API with browser support

## Configuration

### Switching Between Mock and Real Services

The app automatically uses mock services in development. To switch:

1. **Use Mock Service** (default in development):
   ```bash
   # In .env.development
   VITE_USE_MOCK_SERVICES=true
   ```

2. **Use Real Service** (requires backend proxy):
   ```bash
   # In .env.production
   VITE_USE_MOCK_SERVICES=false
   ```

### Service Configuration

The service configuration is handled in `src/config/services.ts`:

```typescript
import { serviceConfig } from '../config/services';

// Automatically selects appropriate service
const results = await serviceConfig.yahooFinance.searchSymbols(query);
```

## Testing the Search Component

With the mock service, you can test all features:

1. **Search Functionality**: Type stock symbols like "AAPL", "MSFT"
2. **Keyboard Navigation**: Use arrow keys, Enter, Escape
3. **Error Handling**: Mock service includes 5% random error rate
4. **Loading States**: Simulated network delays (200-500ms)
5. **Provider Switching**: Toggle between Yahoo Finance and Coingecko

## Implementation Notes

- The mock service maintains the exact same interface as the real Yahoo Finance service
- All TypeScript types and error handling remain identical
- Tests work with both mock and real services
- Easy to switch between services without code changes

## Next Steps for Production

1. Set up a backend API or serverless functions
2. Update `VITE_USE_MOCK_SERVICES=false` in production
3. Configure your API endpoints in the environment variables
4. Test with real Yahoo Finance data through your proxy

The SearchComponent is production-ready and will work seamlessly once you have a backend proxy in place!
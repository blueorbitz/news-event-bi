# Design Document

## Overview

This webapp will be structured as a monorepo with clear separation between frontend and backend concerns. The frontend will use Vite as the build tool with React and TypeScript for modern development experience. The backend will be a minimalistic PHP API server without frameworks, focusing on simplicity and direct HTTP handling.

## Architecture

```mermaid
graph TB
    subgraph "Development Environment"
        FE[Frontend - Vite Dev Server<br/>Port 5173]
        BE[Backend - PHP Built-in Server<br/>Port 8000]
    end
    
    subgraph "Frontend Stack"
        React[React 18]
        TS[TypeScript]
        Vite[Vite Build Tool]
    end
    
    subgraph "Backend Stack"
        PHP[PHP 8.x]
        Router[Simple Router]
        JSON[JSON Handler]
    end
    
    FE --> BE
    React --> FE
    TS --> FE
    Vite --> FE
    PHP --> BE
    Router --> BE
    JSON --> BE
```

## Components and Interfaces

### Frontend Components

1. **Vite Configuration**
   - TypeScript support enabled
   - React plugin configured
   - Proxy configuration for API calls to backend
   - Environment variable support

2. **React Application Structure**
   - `src/App.tsx` - Main application component
   - `src/main.tsx` - Application entry point
   - `src/components/` - Reusable components
   - `src/services/` - API service layer
   - `src/types/` - TypeScript type definitions

3. **API Service Layer**
   - Centralized HTTP client using fetch API
   - Error handling and response parsing
   - Type-safe API calls with TypeScript interfaces

### Backend Components

1. **Entry Point (`index.php`)**
   - Request routing based on URL path and HTTP method
   - CORS headers for development
   - JSON request/response handling

2. **Router System**
   - Simple array-based routing
   - HTTP method support (GET, POST, PUT, DELETE)
   - Route parameter extraction

3. **Response Handler**
   - JSON response formatting
   - HTTP status code management
   - Error response standardization

## Data Models

### API Response Format
```json
{
  "success": boolean,
  "data": any,
  "message": string,
  "timestamp": string
}
```

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": number,
    "message": string
  },
  "timestamp": string
}
```

## Error Handling

### Frontend Error Handling
- API service layer will catch and transform HTTP errors
- Global error boundary for React component errors
- User-friendly error messages displayed in UI

### Backend Error Handling
- Try-catch blocks around all route handlers
- Standardized error response format
- HTTP status codes: 200 (success), 400 (bad request), 404 (not found), 500 (server error)

## Testing Strategy

### Frontend Testing
- Unit tests for components using React Testing Library
- Integration tests for API service layer
- Type checking with TypeScript compiler

### Backend Testing
- Manual testing with tools like Postman or curl
- Simple PHP unit tests for core functions
- API endpoint testing with various HTTP methods

## Development Workflow

### Project Structure
```
webapp/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── backend/
│   ├── api/
│   │   └── routes/
│   ├── index.php
│   └── .htaccess
├── README.md
└── .gitignore
```

### Development Servers
- Frontend: `npm run dev` (Vite dev server on port 5173)
- Backend: `php -S localhost:8000 -t backend/` (PHP built-in server)

### Build Process
- Frontend: `npm run build` generates static files in `dist/`
- Backend: No build process needed, direct PHP execution
- Production: Static frontend files served by web server, PHP backend via Apache/Nginx
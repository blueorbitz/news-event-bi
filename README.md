# Vite React PHP WebApp

A full-stack web application with a modern React frontend built with Vite and TypeScript, paired with a minimalistic PHP backend API.

## Project Structure

```
webapp/
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── services/        # API service layer
│   │   ├── hooks/          # Custom React hooks
│   │   ├── types/          # TypeScript type definitions
│   │   ├── App.tsx         # Main application component
│   │   └── main.tsx        # Application entry point
│   ├── public/             # Static assets
│   ├── package.json        # Frontend dependencies
│   ├── vite.config.ts      # Vite configuration
│   └── tsconfig.json       # TypeScript configuration
├── backend/                 # PHP backend API
│   ├── api/
│   │   └── routes/         # API route definitions
│   ├── index.php           # Backend entry point
│   └── .htaccess          # Apache URL rewriting
├── README.md               # This file
└── .gitignore             # Git ignore rules
```

## Prerequisites

Before you begin, ensure you have the following installed on your system:

### Required Software

- **Node.js** (version 18.0 or higher)
  - Download from [nodejs.org](https://nodejs.org/)
  - Verify installation: `node --version`

- **npm** (comes with Node.js)
  - Verify installation: `npm --version`

- **PHP** (version 8.0 or higher)
  - Download from [php.net](https://www.php.net/downloads.php)
  - Verify installation: `php --version`

### Optional but Recommended

- **Git** for version control
- **VS Code** or your preferred code editor
- **Postman** or similar tool for API testing

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd webapp
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Environment Configuration

Create environment files for different environments:

#### Frontend Environment (.env)

Create `frontend/.env` file:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_ENV=development
```

For production, create `frontend/.env.production`:

```env
VITE_API_BASE_URL=https://your-api-domain.com
VITE_APP_ENV=production
```

## Development

### Starting the Development Servers

You need to run both frontend and backend servers simultaneously for development.

#### Option 1: Using Separate Terminals

**Terminal 1 - Frontend Server:**
```bash
cd frontend
npm run dev
```
- Frontend will be available at: http://localhost:5173
- Hot module replacement enabled for fast development

**Terminal 2 - Backend Server:**
```bash
cd backend
php -S localhost:8000 index.php
```
- Backend API will be available at: http://localhost:8000
- All API routes are prefixed with `/api/`

#### Option 2: Using Background Process (Linux/Mac)

```bash
# Start backend in background
cd backend && php -S localhost:8000 index.php &

# Start frontend
cd frontend && npm run dev
```

### Development Workflow

1. **Frontend Development:**
   - Edit files in `frontend/src/`
   - Changes are automatically reflected due to hot module replacement
   - TypeScript compilation happens automatically

2. **Backend Development:**
   - Edit PHP files in `backend/`
   - Restart the PHP server to see changes: `Ctrl+C` then `php -S localhost:8000`
   - Add new routes in `backend/api/routes/routes.php`

3. **API Communication:**
   - Frontend automatically proxies `/api/*` requests to the backend
   - CORS is configured for development (localhost:5173 ↔ localhost:8000)

## Available Scripts

### Frontend Scripts

```bash
cd frontend

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linting
npm run lint
```

### Backend Scripts

```bash
cd backend

# Start development server
php -S localhost:8000 index.php

# Start with specific host/port
php -S 0.0.0.0:8080 index.php

# Run with router script (if needed)
php -S localhost:8000 router.php
```

## API Documentation

### Base URL
- Development: `http://localhost:8000`
- All routes are prefixed with `/api/`

### Available Endpoints

#### Health Check
```http
GET /api/health
```
Response:
```json
{
  "success": true,
  "data": {
    "status": "OK",
    "server_time": "2024-01-01 12:00:00",
    "php_version": "8.2.0"
  },
  "message": "Backend is running successfully",
  "timestamp": "2024-01-01T12:00:00+00:00"
}
```

#### Test Route with Parameter
```http
GET /api/test/{id}
```
Response:
```json
{
  "success": true,
  "data": {
    "message": "Route with parameter working",
    "id": "123",
    "id_type": "string",
    "all_params": {"id": "123"}
  },
  "timestamp": "2024-01-01T12:00:00+00:00"
}
```

#### JSON POST Example
```http
POST /api/test/json
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com"
}
```

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": 400,
    "message": "Error description"
  },
  "timestamp": "2024-01-01T12:00:00+00:00"
}
```

## Building for Production

### Frontend Build

```bash
cd frontend
npm run build
```

This creates a `frontend/dist/` directory with optimized static files:
- Minified JavaScript and CSS
- Optimized images and assets
- Production-ready HTML

### Production Deployment

#### Option 1: Static Hosting + PHP Server

1. **Frontend (Static Files):**
   - Upload `frontend/dist/` contents to your web server
   - Configure your web server to serve the static files
   - Update `VITE_API_BASE_URL` in production environment

2. **Backend (PHP API):**
   - Upload `backend/` directory to your PHP server
   - Ensure PHP 8.0+ is available
   - Configure Apache/Nginx to route API requests to `backend/index.php`

#### Option 2: Single Server Setup

1. Copy `frontend/dist/` contents to your web server's document root
2. Copy `backend/` directory to the same server
3. Configure your web server to:
   - Serve static files from document root
   - Route `/api/*` requests to `backend/index.php`

### Apache Configuration Example

```apache
# .htaccess in document root
RewriteEngine On

# API routes
RewriteRule ^api/(.*)$ backend/index.php [QSA,L]

# Frontend routes (SPA)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]
```

### Nginx Configuration Example

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/your/webapp;
    index index.html;

    # API routes
    location /api/ {
        try_files $uri $uri/ /backend/index.php?$query_string;
    }

    # Frontend routes (SPA)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # PHP processing
    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }
}
```

## Troubleshooting

### Common Issues

#### Frontend Issues

**Port 5173 already in use:**
```bash
# Kill process using port 5173
npx kill-port 5173
# Or use a different port
npm run dev -- --port 3000
```

**TypeScript errors:**
```bash
# Check TypeScript configuration
npx tsc --noEmit
# Install missing type definitions
npm install --save-dev @types/package-name
```

#### Backend Issues

**Port 8000 already in use:**
```bash
# Use a different port
php -S localhost:8080
# Update VITE_API_BASE_URL accordingly
```

**CORS errors:**
- Ensure backend is running on localhost:8000
- Check that CORS headers are properly set in `backend/index.php`
- Verify frontend proxy configuration in `vite.config.ts`

**PHP errors:**
```bash
# Check PHP error log
tail -f /var/log/php_errors.log
# Enable error reporting in development
ini_set('display_errors', 1);
```

### Development Tips

1. **Hot Reloading:** Frontend changes are reflected immediately, but backend changes require server restart
2. **Debugging:** Use browser developer tools for frontend, `var_dump()` or error logs for backend
3. **API Testing:** Use browser network tab, Postman, or curl to test API endpoints
4. **Environment Variables:** Use `.env` files for configuration, never commit sensitive data

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Test both frontend and backend
5. Commit your changes: `git commit -am 'Add feature'`
6. Push to the branch: `git push origin feature-name`
7. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.
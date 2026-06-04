# Development Guide

## Local Development Environment

### Prerequisites
- Node.js 20+ LTS
- npm or yarn
- PostgreSQL 16 (or use Docker)
- Git

### Initial Setup

#### Option A: Using Script (Recommended)

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

**Windows:**
```cmd
setup.cmd
```

#### Option B: Manual Setup

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..

# Create .env file
cp .env.example .env
# Edit .env with your credentials
```

### Running Development Server

#### Start Both Frontend & Backend

```bash
npm run dev
```

This will:
- Start Express backend on http://localhost:5000
- Start React frontend on http://localhost:5173
- Proxy API calls from frontend to backend

#### Start Only Backend

```bash
npm run server:dev
```

Backend: http://localhost:5000/api/health

#### Start Only Frontend

```bash
cd client
npm run dev
cd ..
```

Frontend: http://localhost:5173

### Database Setup

#### Option 1: Using Docker

```bash
# Start PostgreSQL container
docker-compose up -d postgres

# Apply migrations (automatic on first server start)
# Just start the app and database tables will be created
```

#### Option 2: Local PostgreSQL

```bash
# Create database
psql -U postgres -c "CREATE DATABASE bankingdb;"

# Create user
psql -U postgres -c "CREATE USER bankingadmin WITH PASSWORD 'password';"
psql -U postgres -c "ALTER USER bankingadmin WITH SUPERUSER;"

# Update .env with:
DB_HOST=localhost
DB_USER=bankingadmin
DB_PASSWORD=password
DB_NAME=bankingdb
```

### Project Structure

```
apex-banking/
├── server/                 # Express backend
│   ├── config/
│   │   ├── config.js      # Configuration loader
│   │   └── database.js    # PostgreSQL connection pool
│   ├── models/
│   │   └── initDatabase.js # Database schema
│   ├── middleware/
│   │   ├── auth.js        # Session authentication
│   │   └── validation.js  # Request validation
│   ├── services/
│   │   ├── authService.js       # User auth logic
│   │   ├── kycService.js        # KYC CRUD operations
│   │   └── azureStorageService.js # Azure Blob integration
│   ├── controllers/
│   │   ├── authController.js    # Auth endpoints
│   │   └── kycController.js     # KYC endpoints
│   ├── routes/
│   │   ├── authRoutes.js        # Auth routes
│   │   └── userRoutes.js        # User & KYC routes
│   └── index.js           # Express server entry
│
├── client/                 # React frontend
│   ├── public/            # Static assets
│   ├── src/
│   │   ├── components/    # React components
│   │   │   ├── FileUpload.jsx
│   │   │   ├── KycStatus.jsx
│   │   │   └── *.css      # Component styles
│   │   ├── pages/         # Page components
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── *.css      # Page styles
│   │   ├── services/
│   │   │   ├── api.js           # Axios API client
│   │   │   └── authStore.js     # Zustand state management
│   │   ├── App.jsx        # Main App component
│   │   ├── main.jsx       # React entry point
│   │   └── index.css      # Global styles
│   ├── index.html         # HTML template
│   ├── vite.config.js     # Vite configuration
│   └── package.json       # Frontend dependencies
│
├── .env.example           # Environment template
├── .env                   # Actual env (gitignored)
├── .eslintrc.json         # ESLint config
├── .gitignore             # Git ignore rules
├── package.json           # Backend dependencies
├── README.md              # Project overview
├── API.md                 # API documentation
├── DEPLOYMENT.md          # Azure deployment guide
├── Dockerfile             # Docker image definition
├── docker-compose.yml     # Docker Compose setup
└── web.config             # IIS configuration
```

## Code Style & Conventions

### JavaScript/React

- **Formatting:** ESLint config included (`.eslintrc.json`)
- **Indentation:** 2 spaces
- **Quotes:** Single quotes
- **Semicolons:** Always required
- **Components:** Functional with hooks
- **State Management:** Zustand for auth

### CSS

- **Format:** CSS modules or inline
- **Naming:** BEM-like convention
- **Breakpoints:**
  - Mobile: < 768px
  - Tablet: 768px - 1024px
  - Desktop: > 1024px

### File Naming

- Components: `PascalCase.jsx`
- Services: `camelCase.js`
- Styles: `filename.css`
- Configuration: `camelCase.js`

## Testing

```bash
# No automated tests configured yet
# To add testing:
# npm install --save-dev vitest @testing-library/react

# Then create tests in __tests__ directory
```

## Debugging

### Backend Debugging

```bash
# Run with Node inspector
node --inspect server/index.js

# Access DevTools at chrome://inspect
```

### Frontend Debugging

- Use React Developer Tools extension
- Browser DevTools Console/Network tabs
- Check Vite server output

### Database Debugging

```bash
# Connect to PostgreSQL
psql -h localhost -U bankingadmin -d bankingdb

# Common queries
SELECT * FROM users;
SELECT * FROM kyc_verifications;
```

## Performance Optimization

### Backend
- Connection pooling (pg-pool)
- Database indexes on user_id, status
- Gzip compression
- Static asset caching

### Frontend
- React lazy loading
- Image optimization
- CSS/JS minification (via Vite)
- Browser caching headers

## Common Tasks

### Add a New API Endpoint

1. Create controller function in `server/controllers/`
2. Add route in `server/routes/`
3. Add middleware if needed in `server/middleware/`
4. Call from React via `client/src/services/api.js`

### Add a New React Component

1. Create in `client/src/components/`
2. Add CSS file alongside
3. Import and use in pages
4. Call API methods from `authStore` or `api.js`

### Update Database Schema

1. Modify SQL in `server/models/initDatabase.js`
2. Drop and recreate database:
   ```bash
   psql -U postgres -c "DROP DATABASE bankingdb;"
   ```
3. Restart server (schema recreates automatically)

### Add Environment Variable

1. Add to `.env.example` with description
2. Add to `.env` (git ignored)
3. Reference via `process.env.VARIABLE_NAME`
4. Validate in `server/config/config.js`

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 5000
lsof -i :5000 | grep LISTEN | awk '{print $2}' | xargs kill -9

# Or use different port
PORT=5001 npm run dev
```

### Database Connection Failed

```bash
# Verify connection string in .env
# Test connection:
psql -h localhost -U bankingadmin -d bankingdb -c "SELECT NOW();"
```

### React Component Not Updating

- Check component re-renders (React DevTools)
- Verify state management (Zustand store)
- Check for stale closures
- Review dependency arrays

### API Calls Failing

- Check backend is running
- Verify CORS settings
- Check browser Network tab
- Review server logs

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/my-feature

# Make changes and commit
git add .
git commit -m "feat: add feature description"

# Push to GitHub
git push origin feature/my-feature

# Create Pull Request on GitHub
```

### Commit Message Convention

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation
- `style:` Code style
- `refactor:` Code refactoring
- `test:` Tests
- `chore:` Build/config

## IDE Recommendations

### VS Code Extensions
- ES7+ React/Redux/React-Native snippets
- Prettier - Code formatter
- ESLint
- PostgreSQL
- Azure Tools
- Thunder Client (API testing)

### Settings
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "javascript.suggest.autoImports": true
}
```

## Useful Commands

```bash
# Backend
npm run dev              # Start with auto-reload
node server/index.js    # Direct start
npm install             # Install dependencies

# Frontend
npm run build:client    # Build React
npm run preview         # Preview build

# Database
npm run db:migrate      # Run migrations (manual if implemented)

# Full Stack
npm run dev             # Start everything
npm start               # Production start
npm test                # Run tests (if configured)
```

---

**Need Help?**
- Check API.md for endpoint details
- Review README.md for overview
- Check DEPLOYMENT.md for production setup
- Open GitHub issues for bugs

@echo off
REM Quick start script for Apex Banking KYC Application (Windows)

echo 🏦 Apex Banking KYC Application - Quick Start
echo ============================================
echo.

REM Check if .env exists
if not exist ".env" (
    echo ⚠️  .env file not found. Creating from .env.example...
    copy .env.example .env
    echo 📝 Please update .env with your Azure credentials
)

REM Install dependencies
echo.
echo 📦 Installing backend dependencies...
call npm install

echo.
echo 📦 Installing frontend dependencies...
cd client
call npm install
cd ..

REM Build frontend
echo.
echo 🔨 Building frontend...
call npm run build:client

echo.
echo ✅ All setup complete!
echo.
echo 🚀 Ready to start:
echo    npm run dev       REM Development (both frontend and backend)
echo    npm start         REM Production
echo.
echo 📚 Documentation:
echo    README.md         REM Overview and setup
echo    DEPLOYMENT.md     REM Azure deployment guide
echo    API.md            REM API documentation
echo.

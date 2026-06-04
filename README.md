# Apex Banking KYC Application

## Quick Start

### Prerequisites
- Node.js 20+ LTS
- PostgreSQL 16+
- Azure Account with subscription
- Azure resources set up (as per Appservice_servicebus_azurefunctions.md)

### Setup Instructions

1. **Clone and Install**
```bash
git clone <repo-url>
cd apex-banking
npm install
cd client && npm install && cd ..
```

2. **Environment Setup**
```bash
# Copy and configure environment variables
cp .env.example .env
# Edit .env with your Azure credentials
```

3. **Database Initialization**
The database tables will be created automatically on first server start.

4. **Development**
```bash
# Run both frontend (React on :5173) and backend (Express on :5000)
npm run dev
```

5. **Build for Production**
```bash
npm run build
```

6. **Production Start**
```bash
npm start
```

## Project Structure

```
apex-banking/
├── server/
│   ├── config/          # Configuration (database, Azure)
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Authentication, validation
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic (Auth, KYC, Azure)
│   └── index.js         # Express server entry point
│
├── client/
│   ├── public/          # Static assets
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API client, Zustand store
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html       # HTML template
│   └── vite.config.js   # Vite configuration
│
├── package.json         # Backend dependencies
└── .env.example        # Environment variables template
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### User Profile
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile

### KYC Documents
- `POST /api/user/kyc/upload` - Upload KYC document
- `GET /api/user/kyc` - Get user's KYC records
- `GET /api/user/kyc/:id` - Get specific KYC record
- `DELETE /api/user/kyc/:id` - Delete KYC record
- `GET /api/user/kyc-admin/all` - Get all KYC records (admin)

## Azure Integration

### Document Upload Flow
1. User uploads ID document via React frontend
2. File is uploaded to Azure Blob Storage (`kyc-documents` container)
3. Blob creation triggers Azure Function (`kycProcessor`)
4. Function runs OCR via Azure AI Document Intelligence
5. Extracted data and status are saved to PostgreSQL
6. Notification is sent to Service Bus queue
7. Logic App picks up message and sends email notification

### Environment Variables Mapping
- `STORAGE_CONNECTION_STRING` → Azure Storage Account
- `AZURE_AI_ENDPOINT`, `AZURE_AI_KEY` → Document Intelligence
- `SERVICE_BUS_CONNECTION_STRING` → Service Bus notifications
- `DB_*` → PostgreSQL Flexible Server

## Deployment to Azure App Service

### Via GitHub Actions (Recommended)
```yaml
1. Push code to GitHub
2. Create Azure Service Principal
3. Configure GitHub Actions secrets
4. Actions will auto-deploy on push
```

### Via ZIP Deploy
```bash
# Build
npm run build

# Create ZIP
zip -r app.zip server client package.json -x "node_modules/*" "client/node_modules/*"

# Deploy to Azure (using Kudu or Azure CLI)
az webapp deployment source config-zip --resource-group rg-banking-demo --name app-banking-demo --src app.zip
```

## Testing End-to-End

1. **Register & Login**
   - Access http://localhost:5173
   - Create account with test email

2. **Upload Document**
   - Use sample ID image (JPG/PNG/PDF)
   - Check Azure Blob Storage for uploaded file

3. **Monitor Processing**
   - Check Function App logs for OCR processing
   - Verify PostgreSQL for saved KYC record
   - Check Service Bus for notification message

4. **Email Notification**
   - Check inbox for Logic App email notification
   - Email contains extracted KYC data

## Security Considerations

### Development
- Uses HTTP in development mode
- Secrets stored in `.env` file (never commit)

### Production Checklist
- [ ] Enable HTTPS only on App Service
- [ ] Move secrets to Azure Key Vault
- [ ] Configure Managed Identity for services
- [ ] Set up Private Endpoints for Azure resources
- [ ] Enable Azure AD authentication
- [ ] Configure firewall rules on PostgreSQL
- [ ] Enable Application Insights for monitoring
- [ ] Set up Azure Backup for database
- [ ] Enable audit logging

## Troubleshooting

### Backend connection issues
```bash
# Check if server is running
curl http://localhost:5000/api/health

# Check database connection
# Review .env file for DB credentials
```

### Frontend not connecting to backend
```bash
# Verify proxy in vite.config.js
# Check CORS settings in server/index.js
# Ensure PORT=5000 is available
```

### Azure Storage upload fails
- Verify STORAGE_CONNECTION_STRING
- Check container name matches STORAGE_CONTAINER
- Ensure storage account allows public access

### Document Intelligence OCR not working
- Verify AZURE_AI_ENDPOINT and AZURE_AI_KEY
- Check Document Intelligence pricing tier (needs S0)
- Review Function App logs

## Performance Optimization

- Lazy load React components
- Image compression before upload
- Database query optimization with indexes
- Azure CDN for static assets (production)
- Connection pooling for PostgreSQL

## License
MIT

## Support
For issues and questions, open a GitHub issue or contact support.

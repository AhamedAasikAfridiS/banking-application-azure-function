# 🎯 Quick Reference - Demo Deployment Guide

**Complete checklist to deploy your Azure Banking KYC app from scratch**

---

## ⏱️ Time Required: 60 Minutes

---

## 📋 Phase 1: Azure Resource Setup (30 minutes)

### ✅ Step 1: Resource Group (2 min)
```
Portal → Resource Groups → Create
Name: rg-banking-demo
Region: East US
Create
```

### ✅ Step 2: Storage Account (5 min)
```
Portal → Create Resource → Storage Account
Name: stbankingdemo
Group: rg-banking-demo
Region: East US
Networking: Public access
Create

Then:
Storage Account → Containers → Create
Name: kyc-documents
Access: Blob

Save: STORAGE_CONNECTION_STRING
(Security + Networking → Access Keys → Connection string)
```

### ✅ Step 3: PostgreSQL Database (5 min)
```
Portal → Create Resource → PostgreSQL Flexible Server
Name: psql-banking-demo
Group: rg-banking-demo
Admin: bankingadmin
Password: YourPassword123!
Region: East US
Tier: B1ms
Networking: Public access + Allow Azure services

Then:
→ Databases → Add → bankingdb

Save: DB_HOST, DB_USER, DB_PASSWORD, DB_NAME

Run SQL (Cloud Shell):
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE kyc_verifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  document_name VARCHAR(255) NOT NULL,
  blob_url TEXT,
  status VARCHAR(50) DEFAULT 'pending',
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  date_of_birth VARCHAR(50),
  document_number VARCHAR(100),
  country VARCHAR(100),
  confidence FLOAT,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### ✅ Step 4: Azure AI Service (5 min)
```
Portal → Create Resource → Document Intelligence
Name: ai-banking-demo
Group: rg-banking-demo
Region: East US
Tier: S0
Networking: All networks

Save: AZURE_AI_ENDPOINT, AZURE_AI_KEY
(Keys and Endpoint → Copy both)
```

### ✅ Step 5: Service Bus (5 min)
```
Portal → Create Resource → Service Bus
Name: sb-banking-demo
Group: rg-banking-demo
Region: East US
Tier: Basic

Then:
Service Bus → Queues → Create
Name: kyc-notifications

Save: SERVICE_BUS_CONNECTION_STRING
(Shared Access Policies → RootManageSharedAccessKey → Copy)
```

### ✅ Step 6: App Service Plan (2 min)
```
Portal → Create Resource → App Service Plan
Name: asp-banking-demo
Group: rg-banking-demo
OS: Linux
Region: East US
Tier: Basic B1
```

### ✅ Step 7: App Service (2 min)
```
Portal → Create Resource → App Service
Name: app-banking-demo
Group: rg-banking-demo
Runtime: Node 20 LTS
Region: East US
Plan: asp-banking-demo

Then:
App Service → Settings → Environment Variables → Add All:

STORAGE_CONNECTION_STRING = [from Step 2]
DB_HOST = psql-banking-demo.postgres.database.azure.com
DB_PORT = 5432
DB_NAME = bankingdb
DB_USER = bankingadmin
DB_PASSWORD = [your password]
NODE_ENV = production

Apply → Confirm
```

---

## ⚡ Phase 2: Azure Function Setup (15 minutes)

### ✅ Step 1: Create Function App
```
Portal → Create Resource → Function App
Name: func-kyc-processor
Group: rg-banking-demo
Runtime: Node.js 20 LTS
Region: East US
Plan: Consumption
Storage: stbankingdemo
```

### ✅ Step 2: Add Environment Variables
```
Function App → Settings → Environment Variables

Add:
STORAGE_CONNECTION_STRING = [from storage]
AZURE_AI_ENDPOINT = [from AI]
AZURE_AI_KEY = [from AI]
SERVICE_BUS_CONNECTION_STRING = [from Service Bus]
SERVICE_BUS_QUEUE = kyc-notifications
DB_HOST = psql-banking-demo.postgres.database.azure.com
DB_PORT = 5432
DB_NAME = bankingdb
DB_USER = bankingadmin
DB_PASSWORD = [your password]

Apply
```

### ✅ Step 3: Create Blob-Triggered Function
```
Function App → Functions → Create
Template: Blob Storage trigger
Name: kycProcessor
Path: kyc-documents/{name}
Connection: STORAGE_CONNECTION_STRING

Create
```

### ✅ Step 4: Configure function.json
```
Function → Code + Test → function.json

Replace with:
{
  "bindings": [
    {
      "name": "myBlob",
      "type": "blobTrigger",
      "direction": "in",
      "path": "kyc-documents/{name}",
      "connection": "STORAGE_CONNECTION_STRING",
      "dataType": "binary"
    }
  ]
}

Save
```

### ✅ Step 5: Add index.js Code
```
See: AZURE_FUNCTION_SETUP.md for complete index.js code

Copy entire code into:
Function → Code + Test → index.js

Save
```

### ✅ Step 6: Add package.json Dependencies
```
Function → Code + Test → + Add file → package.json

{
  "name": "kyc-processor",
  "version": "1.0.0",
  "dependencies": {
    "@azure/ai-form-recognizer": "^5.0.0",
    "@azure/service-bus": "^7.9.0",
    "pg": "^8.11.0"
  }
}

Save

Then:
Function App → Development Tools → Console

cd /home/site/wwwroot/kycProcessor
npm install
```

---

## 🌐 Phase 3: Deploy Web App (10 minutes)

### Option A: Use Pre-built App (RECOMMENDED)
```
From this project:
1. Copy entire apex-banking folder
2. Update .env with your Azure credentials
3. Run: npm install && npm run build
4. Deploy ZIP to App Service
```

### Option B: Deploy Minimal App
```
See: MINIMAL_APP_EXAMPLE.md

Create folder:
banking-app/
  server.js
  package.json
  public/
    index.html

Run:
npm install
npm start (local test)

Then ZIP & deploy
```

### Deploy to Azure
```
Option 1 (ZIP Deploy):
1. ZIP your app
2. App Service → Deployment → Deployment Center
3. Upload ZIP
4. Wait for completion

Option 2 (GitHub):
1. Push code to GitHub
2. App Service → Deployment Center
3. Connect GitHub repo
4. Auto-deploys on push
```

---

## 🧪 Phase 4: Testing (5 minutes)

### Test 1: Access Application
```
URL: https://app-banking-demo.azurewebsites.net
(or http:// for demo)

Should see: Login/Register page
```

### Test 2: Register & Login
```
1. Click "Register"
2. Enter: Email, Password, Name
3. Submit
4. Should see: Dashboard
```

### Test 3: Upload Document
```
1. On dashboard, click "Upload Document"
2. Select ID image (JPG/PNG/PDF)
3. Click upload
4. Should see: "Processing started..." message
```

### Test 4: Monitor Function
```
Portal → Function App → kycProcessor → Monitor
Look for: 
✅ "OCR SUCCESS"
✅ "Database Record Saved"
✅ "Service Bus Notification Sent"
```

### Test 5: Check Database
```
Portal → PostgreSQL → Cloud Shell

psql -h psql-banking-demo.postgres.database.azure.com -U bankingadmin -d bankingdb

SELECT * FROM kyc_verifications ORDER BY created_at DESC LIMIT 1;

Should see: Your uploaded document with extracted data
```

### Test 6: View Dashboard
```
Go back to app dashboard
Click "My KYC Records"

Should see: Document card with:
- Document name
- Status (pending/verified)
- Extracted info (if processed)
```

---

## 📊 Configuration Checklist

| Resource | Name | Status |
|----------|------|--------|
| Resource Group | rg-banking-demo | ✓ |
| Storage Account | stbankingdemo | ✓ |
| Blob Container | kyc-documents | ✓ |
| PostgreSQL | psql-banking-demo | ✓ |
| Database | bankingdb | ✓ |
| AI Service | ai-banking-demo | ✓ |
| Service Bus | sb-banking-demo | ✓ |
| Queue | kyc-notifications | ✓ |
| Function App | func-kyc-processor | ✓ |
| Function | kycProcessor | ✓ |
| App Service Plan | asp-banking-demo | ✓ |
| App Service | app-banking-demo | ✓ |

---

## 🔑 Credentials Summary

**Keep these saved in notepad:**

```
Storage Connection String:
DefaultEndpointsProtocol=https;AccountName=...

Database Details:
Host: psql-banking-demo.postgres.database.azure.com
User: bankingadmin
Password: [your-password]
Database: bankingdb

Azure AI:
Endpoint: https://ai-banking-demo.cognitiveservices.azure.com/
Key: [your-key]

Service Bus:
Connection: Endpoint=sb://sb-banking-demo.servicebus.windows.net/;...
Queue: kyc-notifications
```

---

## 🆘 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| **Blob upload fails** | Check STORAGE_CONNECTION_STRING in App Settings |
| **Function not triggering** | Verify function.json path matches container name |
| **OCR returns no data** | Ensure document is clear ID image, AI_KEY is correct |
| **DB connection error** | Check firewall allows "Allow Azure services" |
| **Function timeout** | Document may be too large or unclear |
| **Can't login** | Verify PostgreSQL tables created with SQL |

---

## 📝 Environment Variables Template

Save as `.env` in your app folder:

```
# App
NODE_ENV=production
PORT=5000

# Storage
STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=stbankingdemo;...
STORAGE_CONTAINER=kyc-documents

# Database
DB_HOST=psql-banking-demo.postgres.database.azure.com
DB_PORT=5432
DB_NAME=bankingdb
DB_USER=bankingadmin
DB_PASSWORD=YourPassword123!

# Azure AI
AZURE_AI_ENDPOINT=https://ai-banking-demo.cognitiveservices.azure.com/
AZURE_AI_KEY=your-ai-key

# Service Bus
SERVICE_BUS_CONNECTION_STRING=Endpoint=sb://sb-banking-demo.servicebus.windows.net/;...
SERVICE_BUS_QUEUE=kyc-notifications

# Session
SESSION_SECRET=demo-secret-key-change-this-in-production
```

---

## 📱 Testing Flow

```
1. Open app → Register
2. Login → See dashboard
3. Upload ID document
4. Check function logs (should show OCR processing)
5. Wait 5 seconds
6. Refresh dashboard
7. See extracted KYC data
8. Check database for record
9. Check Service Bus for message
```

---

## 🚀 Architecture at a Glance

```
User App (App Service)
       ↓
    Upload
       ↓
Blob Storage
       ↓
  [Auto-trigger]
       ↓
Azure Function
    ↙ ↓ ↘
OCR  DB  Bus
     ↓    ↓
PostgreSQL Service Bus
           ↓
        [Email]
```

---

## 💾 Important URLs

| Service | URL |
|---------|-----|
| App | `https://app-banking-demo.azurewebsites.net` |
| Portal | `https://portal.azure.com` |
| Storage | Portal → Storage Account → stbankingdemo |
| Database | Portal → PostgreSQL → psql-banking-demo |
| Function | Portal → Function App → func-kyc-processor |
| Service Bus | Portal → Service Bus → sb-banking-demo |

---

## ⚠️ Important Demo Notes

- ❌ **No HTTPS** - Demo only (Portal allows HTTP)
- ✓ **Public Access** - Everything is publicly accessible
- ⚠️ **Passwords in Env Vars** - Not production-ready
- ⚠️ **No VNet/Private Endpoints** - Demo uses public endpoints
- ⚠️ **No API Authentication** - Basic session auth only

**For Production:**
- ✓ Enable HTTPS
- ✓ Use Key Vault for secrets
- ✓ Set up Private Endpoints
- ✓ Configure firewall rules
- ✓ Enable Azure AD
- ✓ Add monitoring/alerts

---

## 📚 Related Documentation

| Document | Purpose |
|----------|---------|
| [DEMO_README.md](DEMO_README.md) | Full setup guide |
| [AZURE_FUNCTION_SETUP.md](AZURE_FUNCTION_SETUP.md) | Function details |
| [MINIMAL_APP_EXAMPLE.md](MINIMAL_APP_EXAMPLE.md) | Sample app code |
| [README.md](README.md) | Project overview |

---

## ✅ Post-Demo Next Steps

1. **Secure It**
   - Enable HTTPS
   - Use Key Vault
   - Add firewall rules

2. **Monitor It**
   - Set up Application Insights
   - Add alerts for errors
   - Track performance

3. **Scale It**
   - Use auto-scale rules
   - Optimize database queries
   - Add CDN for static files

4. **Enhance It**
   - Add email notifications properly
   - Implement API rate limiting
   - Add comprehensive logging
   - Deploy to staging first

---

**Total Setup Time: ~60 minutes**  
**Estimated Cost: $20-30/day (demo tier)**  
**Status: ✅ Demo Ready**

---

**Questions? Check the troubleshooting section or review the detailed markdown files!** 🚀

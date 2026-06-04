# 🏦 Azure Banking App - KYC Verification Demo

**A simple banking application demonstrating KYC document verification using Azure services (No HTTPS, Public Access - Demo Only)**

---

## 📋 Quick Overview

This demo deploys a banking app on **Azure App Service** that:
1. Allows users to **upload ID documents** to **Blob Storage**
2. Triggers **Azure Function** automatically on upload
3. **Azure Function performs OCR** using Azure AI to extract KYC data
4. Sends **email notifications** via **Service Bus**
5. Stores data in **PostgreSQL Flexible Server**

```
User uploads document → Blob Storage → Azure Function (OCR) → PostgreSQL + Service Bus (Email)
```

---

## 🎯 What You'll Create

| Resource | Purpose |
|----------|---------|
| Resource Group | Container for all resources |
| Storage Account | Blob storage for documents |
| PostgreSQL Flexible Server | Database for user & KYC data |
| Azure Function App | FaaS for OCR processing |
| App Service Plan | Hosting for web app |
| App Service | Your banking web application |
| Service Bus Namespace | Message queue for notifications |
| AI Services (Document Intelligence) | OCR extraction |

---

## ✅ Prerequisites

- Azure Account (with active subscription)
- Notepad (to save connection strings & keys)
- No Azure CLI needed - **Portal only**
- Web browser

---

# 🚀 Step-by-Step Setup

## Step 1: Create Resource Group

> **Portal** → **Resource Groups** → **Create**

```
Name: rg-banking-demo
Region: East US
```

Click **Review + Create → Create**

---

## Step 2: Create Storage Account (Blob Storage)

> **Portal** → **Create a resource** → Search `Storage Account` → **Create**

```
Resource Group: rg-banking-demo
Name: stbankingdemo (must be globally unique, lowercase, no hyphens)
Region: East US
Performance: Standard
Redundancy: LRS
```

**Networking Tab:**
- Select: **Enable public access from all networks**

Click **Create**

### Create Blob Container

> Storage Account → **Containers** → **+ Container**

```
Name: kyc-documents
Public access level: Blob (anonymous read access for blobs only)
```

Click **Create**

### Get Connection String

> Storage Account → **Security + Networking** → **Access Keys** → Click **Show** → Copy **Connection string**

**📋 SAVE AS:** `STORAGE_CONNECTION_STRING`

---

## Step 3: Create Azure AI Service (Document Intelligence)

> **Portal** → **Create a resource** → Search `Document Intelligence` → **Create**

```
Resource Group: rg-banking-demo
Name: ai-banking-demo
Region: East US
Pricing tier: S0 (Standard - required for OCR)
```

**Networking Tab:** Allow all networks

Click **Create**

### Get AI Keys

> Resource → **Keys and Endpoint**

**📋 SAVE AS:**
- `AZURE_AI_ENDPOINT` (e.g., https://ai-banking-demo.cognitiveservices.azure.com/)
- `AZURE_AI_KEY` (Key 1)

---

## Step 4: Create PostgreSQL Flexible Server

> **Portal** → **Create a resource** → Search `Azure Database for PostgreSQL - Flexible Server` → **Create**

**Basics Tab:**
```
Resource Group: rg-banking-demo
Server name: psql-banking-demo
Region: East US
PostgreSQL version: 16
Workload type: Development
Compute + Storage: Burstable B1ms (cheapest for demo)
Admin username: bankingadmin
Password: YourStrongPassword123!
```

**Networking Tab:**
```
Connectivity method: Public access (allowed IP addresses)
✓ Allow public access from any Azure service
✓ Add current client IP address
```

Click **Create** (Takes ~5 minutes)

### Create Database

> PostgreSQL Server → **Databases** → **+ Add**

```
Database name: bankingdb
```

Click **Save**

### Create Database Tables

> PostgreSQL Server → **Cloud Shell** (or connect via pgAdmin/DBeaver)

Run this SQL:

```sql
-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- KYC Verifications table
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

**📋 SAVE AS:**
- `DB_HOST`: psql-banking-demo.postgres.database.azure.com
- `DB_USER`: bankingadmin
- `DB_PASSWORD`: YourStrongPassword123!
- `DB_NAME`: bankingdb

---

## Step 5: Create Service Bus (Email Notifications)

> **Portal** → **Create a resource** → Search `Service Bus` → **Create**

```
Resource Group: rg-banking-demo
Namespace name: sb-banking-demo
Region: East US
Pricing tier: Basic
```

Click **Create**

### Create Queue

> Service Bus Namespace → **Queues** → **+ Queue**

```
Name: kyc-notifications
Max delivery count: 10
```

Click **Create**

### Get Connection String

> Service Bus Namespace → **Settings** → **Shared Access Policies** → **RootManageSharedAccessKey** → Click **Copy**

**📋 SAVE AS:** `SERVICE_BUS_CONNECTION_STRING`

---

## Step 6: Create Azure Function (OCR Processor)

> **Portal** → **Create a resource** → Search `Function App` → **Create**

**Basics Tab:**
```
Resource Group: rg-banking-demo
Function App name: func-kyc-processor
Runtime stack: Node.js
Version: 20 LTS
Region: East US
Hosting option: Consumption (Serverless)
OS: Linux
```

**Storage Tab:**
- Select: stbankingdemo (created earlier)

Click **Create**

### Add Environment Variables

> Function App → **Settings** → **Environment Variables** → **+ Add** (Add one by one)

| Name | Value |
|------|-------|
| `STORAGE_CONNECTION_STRING` | *(Your storage connection string)* |
| `AZURE_AI_ENDPOINT` | *(Your AI endpoint)* |
| `AZURE_AI_KEY` | *(Your AI key)* |
| `SERVICE_BUS_CONNECTION_STRING` | *(Your Service Bus connection)* |
| `SERVICE_BUS_QUEUE` | `kyc-notifications` |
| `DB_HOST` | `psql-banking-demo.postgres.database.azure.com` |
| `DB_PORT` | `5432` |
| `DB_NAME` | `bankingdb` |
| `DB_USER` | `bankingadmin` |
| `DB_PASSWORD` | *(Your DB password)* |

Click **Apply → Confirm**

### Create Function

> Function App → **Functions** → **+ Create**

```
Development environment: Develop in portal
Template: Azure Blob Storage trigger
New function name: kycProcessor
Path: kyc-documents/{name}
Storage account connection: STORAGE_CONNECTION_STRING
```

Click **Create**

### Configure function.json

> Function → **Code + Test** → Select `function.json` → Replace contents:

```json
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
```

Click **Save**

### Add index.js Code

> Function → **Code + Test** → Select `index.js` → Replace contents:

```javascript
const { DocumentAnalysisClient, AzureKeyCredential } = require("@azure/ai-form-recognizer");
const { ServiceBusClient } = require("@azure/service-bus");
const { Client } = require("pg");

module.exports = async function (context, myBlob) {
  const blobName = context.bindingData.name;
  context.log(`🔄 Processing: ${blobName} (${myBlob.length} bytes)`);

  let extractedFields = {};

  // ━━━━━ 1. OCR via Azure Document Intelligence ━━━━━
  try {
    const aiClient = new DocumentAnalysisClient(
      process.env.AZURE_AI_ENDPOINT,
      new AzureKeyCredential(process.env.AZURE_AI_KEY)
    );

    const poller = await aiClient.beginAnalyzeDocument(
      "prebuilt-idDocument",
      Buffer.from(myBlob)
    );

    const result = await poller.pollUntilDone();

    if (result.documents && result.documents.length > 0) {
      const doc = result.documents[0];
      extractedFields = {
        firstName:      doc.fields.FirstName?.value      || null,
        lastName:       doc.fields.LastName?.value       || null,
        dateOfBirth:    doc.fields.DateOfBirth?.value    || null,
        documentNumber: doc.fields.DocumentNumber?.value || null,
        country:        doc.fields.CountryRegion?.value  || null,
        confidence:     doc.confidence                   || null,
      };
      context.log(`✅ OCR Success:`, extractedFields);
    }
  } catch (err) {
    context.log.error(`❌ OCR Failed: ${err.message}`);
  }

  // ━━━━━ 2. Update PostgreSQL ━━━━━
  const dbClient = new Client({
    host:     process.env.DB_HOST,
    port:     parseInt(process.env.DB_PORT || "5432"),
    database: process.env.DB_NAME,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl:      { rejectUnauthorized: false },
  });

  try {
    await dbClient.connect();
    const userId = blobName.split("_")[0] || "unknown";

    await dbClient.query(
      `INSERT INTO kyc_verifications
       (user_id, document_name, blob_url, status, first_name, last_name,
        date_of_birth, document_number, country, confidence, processed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
      [
        userId,
        blobName,
        `https://stbankingdemo.blob.core.windows.net/kyc-documents/${blobName}`,
        extractedFields.firstName ? "verified" : "pending",
        extractedFields.firstName || null,
        extractedFields.lastName || null,
        extractedFields.dateOfBirth || null,
        extractedFields.documentNumber || null,
        extractedFields.country || null,
        extractedFields.confidence || null,
      ]
    );
    context.log(`✅ Database updated`);
  } catch (err) {
    context.log.error(`❌ Database Error: ${err.message}`);
  } finally {
    await dbClient.end();
  }

  // ━━━━━ 3. Send Service Bus Notification ━━━━━
  try {
    const sbClient = new ServiceBusClient(process.env.SERVICE_BUS_CONNECTION_STRING);
    const sender = sbClient.createSender(process.env.SERVICE_BUS_QUEUE);

    const message = {
      event: "KYC_PROCESSED",
      document: blobName,
      status: extractedFields.firstName ? "verified" : "pending",
      extractedData: extractedFields,
      timestamp: new Date().toISOString(),
    };

    await sender.sendMessages({ body: JSON.stringify(message) });
    context.log(`✅ Service Bus notification sent`);
    await sender.close();
    await sbClient.close();
  } catch (err) {
    context.log.error(`❌ Service Bus Error: ${err.message}`);
  }
};
```

Click **Save**

### Add package.json

> Function → **Code + Test** → **+ Add file** → Name: `package.json`

```json
{
  "name": "kyc-processor",
  "version": "1.0.0",
  "dependencies": {
    "@azure/ai-form-recognizer": "^5.0.0",
    "@azure/service-bus": "^7.9.0",
    "pg": "^8.11.0"
  }
}
```

Click **Save**

### Install Dependencies

> Function App → **Development Tools** → **Console**

```bash
cd /home/site/wwwroot/kycProcessor
npm install
```

---

## Step 7: Create App Service Plan & Deploy App

> **Portal** → **Create a resource** → Search `App Service Plan` → **Create**

```
Resource Group: rg-banking-demo
Name: asp-banking-demo
OS: Linux
Region: East US
Pricing tier: Basic B1
```

Click **Create**

### Create App Service

> **Portal** → **Create a resource** → Search `App Service` → **Create**

```
Resource Group: rg-banking-demo
Name: app-banking-demo
Publish: Code
Runtime stack: Node 20 LTS
OS: Linux
Region: East US
App Service Plan: asp-banking-demo
```

Click **Create**

### Add Environment Variables

> App Service → **Settings** → **Environment Variables** → **+ Add**

| Name | Value |
|------|-------|
| `STORAGE_CONNECTION_STRING` | *(Your storage connection string)* |
| `STORAGE_CONTAINER` | `kyc-documents` |
| `DB_HOST` | `psql-banking-demo.postgres.database.azure.com` |
| `DB_PORT` | `5432` |
| `DB_NAME` | `bankingdb` |
| `DB_USER` | `bankingadmin` |
| `DB_PASSWORD` | *(Your DB password)* |
| `NODE_ENV` | `production` |

Click **Apply → Confirm**

---

## Step 8: Deploy Web Application

### Option A: ZIP Deploy

1. **Build your app** (from generated code earlier):
```bash
npm run build
```

2. **Create ZIP** (from root directory):
```bash
zip -r app.zip server client/dist package.json -x "node_modules/*"
```

3. **Deploy via Azure Portal**:
> App Service → **Deployment** → **Deployment Center** → Choose deployment method → Upload ZIP

### Option B: GitHub Actions

> App Service → **Deployment** → **Deployment Center** → **GitHub** → Connect repo

---

## 🧪 Testing End-to-End

### 1. Access Application
```
https://app-banking-demo.azurewebsites.net
```

### 2. Register & Login
- Create test account
- Login with credentials

### 3. Upload Document
- Upload ID document (JPG/PNG/PDF)
- Document uploaded to: `stbankingdemo/kyc-documents/`

### 4. Monitor Function Execution
> Function App → **kycProcessor** → **Monitor**

Check logs for:
- ✅ OCR success
- ✅ Database update
- ✅ Service Bus notification

### 5. Verify Database
> PostgreSQL Server → **Cloud Shell**

```sql
SELECT * FROM kyc_verifications ORDER BY created_at DESC LIMIT 1;
```

Expected output:
```
id | user_id | first_name | last_name | country | confidence | status
1  | 1       | John       | Doe       | US      | 0.98      | verified
```

### 6. Check Service Bus
> Service Bus → **kyc-notifications** → **Service Bus Explorer**

See message in queue with extracted KYC data

---

## 📊 Architecture Summary

```
┌─────────────────────────────────────────────────────────────┐
│                    User Browser                              │
└────────────────────────┬────────────────────────────────────┘
                         │
                    Upload Document
                         │
          ┌──────────────▼────────────────┐
          │   App Service (Node.js App)   │
          │  app-banking-demo             │
          └──────────────┬────────────────┘
                         │
          ┌──────────────┴────────────────┐
          │                               │
    ┌─────▼──────┐              ┌────────▼─────────┐
    │ PostgreSQL  │              │ Blob Storage      │
    │ Flexible    │              │ kyc-documents     │
    │ Server      │              └────────┬──────────┘
    │ bankingdb   │                      │
    └─────▲──────┘              ┌────────▼──────────┐
          │                      │ Azure Function     │
          │              ┌───────▼──────────────┐   │
          │              │  kycProcessor        │   │
          │              │  (Node.js FaaS)      │   │
          │              └───────┬──────────────┘   │
          │                      │                   │
          │       ┌──────────────┼──────────────┐   │
          │       │              │              │   │
    ┌─────┴───────▼──┐  ┌────────▼─────┐  ┌──▼────▼───┐
    │  Update DB     │  │  Azure AI     │  │Service Bus │
    │  KYC Status    │  │  OCR Extract  │  │Notification│
    └────────────────┘  └───────────────┘  └───────────┘
```

---

## 🔑 Key Configuration Files

### App Service - package.json
```json
{
  "name": "banking-kyc-app",
  "version": "1.0.0",
  "main": "server/index.js",
  "scripts": {
    "start": "node server/index.js",
    "build": "npm run build:client",
    "build:client": "cd client && npm run build && cd .."
  },
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.0",
    "@azure/storage-blob": "^12.17.0",
    "bcryptjs": "^2.4.3",
    "express-session": "^1.17.3"
  }
}
```

### Web App - server/index.js (Excerpt)
```javascript
const express = require('express');
const { BlobServiceClient } = require("@azure/storage-blob");
const { Pool } = require('pg');

const app = express();

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: true
});

// Upload endpoint
app.post('/api/upload', async (req, res) => {
  try {
    const blobServiceClient = BlobServiceClient.fromConnectionString(
      process.env.STORAGE_CONNECTION_STRING
    );
    const containerClient = blobServiceClient.getContainerClient('kyc-documents');
    
    const blobName = `${req.user.id}_${Date.now()}_${req.file.originalname}`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    
    await blockBlobClient.uploadData(req.file.buffer);
    
    // Save to DB
    await pool.query(
      `INSERT INTO kyc_verifications (user_id, document_name, blob_url, status)
       VALUES ($1, $2, $3, $4)`,
      [req.user.id, req.file.originalname, blockBlobClient.url, 'pending']
    );
    
    res.json({ success: true, message: 'Document uploaded. Processing started...' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 5000);
```

---

## 📝 Quick Reference

| What | Where |
|------|-------|
| Storage Account | Portal → Storage Account → stbankingdemo |
| Database | Portal → PostgreSQL Server → psql-banking-demo |
| Function Logs | Portal → Function App → kycProcessor → Monitor |
| Service Bus Messages | Portal → Service Bus → kyc-notifications → Explorer |
| App Logs | Portal → App Service → Log Stream |
| Upload Document | https://app-banking-demo.azurewebsites.net/upload |

---

## ⚠️ Important Demo Notes

| ⚠️ Security Issue | ✅ Production Solution |
|------------------|----------------------|
| No HTTPS | Enable "HTTPS Only" on App Service |
| Public Access | Use Private Endpoints & VNet Delegation |
| Passwords in Env Vars | Use Azure Key Vault |
| No Firewall | Add IP restrictions to PostgreSQL |
| Blob is Public | Use SAS tokens or Managed Identity |
| No Encryption | Enable Storage Encryption at Rest |

---

## 🆘 Troubleshooting

### Function Not Triggering
```
✗ Check: Function App → Monitor → Logs
✗ Check: Blob container name matches function.json path
✗ Check: STORAGE_CONNECTION_STRING set correctly
```

### Database Connection Failed
```
✗ Verify: DB_HOST = psql-banking-demo.postgres.database.azure.com
✗ Verify: PostgreSQL firewall allows App Service IP
✗ Verify: "Allow public access from any Azure service" is checked
```

### OCR Not Working
```
✗ Check: Azure AI endpoint format (ends with /)
✗ Check: AI_KEY is valid (not URL)
✗ Check: Document file is valid image/PDF
✗ Check: AI Service pricing tier is S0 (not free tier)
```

### Service Bus Not Sending
```
✗ Check: Service Bus connection string format
✗ Check: Queue name is "kyc-notifications"
✗ Check: Service Bus namespace allows public access
```

---

## 📚 Resources

- [Azure Storage Docs](https://docs.microsoft.com/azure/storage/)
- [Azure Functions Docs](https://docs.microsoft.com/azure/azure-functions/)
- [Azure AI Docs](https://docs.microsoft.com/azure/ai-services/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Service Bus Docs](https://docs.microsoft.com/azure/service-bus-messaging/)

---

## ✅ Deployment Checklist

- [ ] Resource Group created
- [ ] Storage Account created with kyc-documents container
- [ ] PostgreSQL created with tables
- [ ] Service Bus created with kyc-notifications queue
- [ ] Azure AI Service created (S0 tier)
- [ ] Azure Function created with code & env vars
- [ ] App Service Plan created
- [ ] App Service created with env vars
- [ ] Application code deployed to App Service
- [ ] End-to-end test completed successfully
- [ ] Function logs show OCR processing
- [ ] Database has KYC records
- [ ] Service Bus has messages

---

**Status:** ✅ Ready for Demo  
**Duration:** ~45 minutes setup  
**Cost:** $15-30/day (demo tier)  
**HTTPS:** ❌ (Demo - Portal only)  
**Production Ready:** ❌ (Add security hardening)

---

**Next Steps After Demo:**
1. Add HTTPS (SSL certificates)
2. Enable Private Endpoints
3. Move to Key Vault for secrets
4. Add Azure AD authentication
5. Enable VNet delegation
6. Implement email service properly
7. Add monitoring & alerts

---

**Happy Deploying! 🚀**

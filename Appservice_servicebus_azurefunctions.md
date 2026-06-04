# 🏦 Azure Banking App — KYC Demo (Portal UI Only)

A demo banking application built with **Node.js** on **Azure App Service**, using **Azure Functions (Node.js)** for KYC OCR processing, **Azure AI Document Intelligence**, **Blob Storage**, **Service Bus**, and **PostgreSQL Flexible Server** — all configured via the Azure Portal. No CLI. No HTTPS. Everything public. Starting from an empty subscription.

---

## 🗺️ Architecture Overview

```
User (Browser)
      │
      ▼
[Node.js Banking App]  ──  uploads KYC doc  ──▶  [Blob Storage: kyc-documents]
[Azure App Service]                                        │
      │                                         BlobCreated trigger
      │ reads/writes user & KYC status                    ▼
      ▼                                       [Azure Function: kycProcessor]
[PostgreSQL Flexible Server]                  (Node.js — index.js + function.json)
                                                           │
                                              ┌────────────┴────────────┐
                                              ▼                         ▼
                                 [Azure AI Document Intelligence]  [Service Bus Queue]
                                      (OCR → extract KYC fields)        │
                                              │                          ▼
                                              └── updates DB status  [Logic App → Email]
```

---

## 📋 Before You Start

- Active Azure account with a subscription
- Node.js banking app code ready (`.zip` for deployment)
- A sample ID document (JPEG/PNG/PDF) for testing
- Notepad open — you'll copy keys, connection strings, and DB credentials across steps

---

## 🔧 Step 1 — Resource Group

> Portal → **Resource Groups** → **+ Create**

| Field | Value |
|---|---|
| Subscription | Your subscription |
| Resource group | `rg-banking-demo` |
| Region | `East US` |

Click **Review + Create → Create**

---

## 🗃️ Step 2 — Storage Account + Blob Container

> Portal → **Create a resource** → search `Storage Account` → **Create**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Storage account name | `stbankingdemo` *(globally unique, lowercase, no hyphens)* |
| Region | `East US` |
| Performance | `Standard` |
| Redundancy | `LRS` |

**Networking tab:**
- Connectivity: `Enable public access from all networks`

Click **Review + Create → Create**

### Create Blob Container

> Storage Account → **Containers** → **+ Container**

| Field | Value |
|---|---|
| Name | `kyc-documents` |
| Public access level | `Blob (anonymous read access for blobs only)` |

Click **Create**

### Copy Connection String

> Storage Account → **Security + Networking** → **Access Keys**

- Click **Show** next to `key1` → **Connection string**
- 📋 Save as **`STORAGE_CONNECTION_STRING`**

---

## 🤖 Step 3 — Azure AI Document Intelligence

> Portal → **Create a resource** → search `Document Intelligence` → **Create**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Name | `ai-banking-demo` |
| Region | `East US` |
| Pricing tier | `S0` |

**Networking tab:** Allow `All networks`

Click **Review + Create → Create**

### Copy Key and Endpoint

> Resource → **Keys and Endpoint**

- 📋 Copy **Key 1** → save as **`AZURE_AI_KEY`**
- 📋 Copy **Endpoint** → save as **`AZURE_AI_ENDPOINT`**
  *(e.g. `https://ai-banking-demo.cognitiveservices.azure.com/`)*

---

## 📨 Step 4 — Service Bus

### Create Namespace

> Portal → **Create a resource** → search `Service Bus` → **Create**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Namespace name | `sb-banking-demo` |
| Region | `East US` |
| Pricing tier | `Basic` |

Click **Review + Create → Create**

### Create Queue

> Service Bus Namespace → **Queues** → **+ Queue**

| Field | Value |
|---|---|
| Name | `kyc-notifications` |
| Max delivery count | `10` |

Click **Create**

### Copy Connection String

> Service Bus Namespace → **Settings** → **Shared Access Policies** → **RootManageSharedAccessKey**

- 📋 Copy **Primary Connection String** → save as **`SERVICE_BUS_CONNECTION_STRING`**

---

## 🐘 Step 5 — PostgreSQL Flexible Server

> Portal → **Create a resource** → search `Azure Database for PostgreSQL` → **Create**
> Choose **Flexible server**

**Basics tab:**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Server name | `psql-banking-demo` *(globally unique)* |
| Region | `East US` |
| PostgreSQL version | `16` |
| Workload type | `Development` |
| Compute + Storage | `Burstable B1ms` *(cheapest for demo)* |
| Admin username | `bankingadmin` |
| Password | *(set a strong password, save it)* |

**Networking tab:**

| Field | Value |
|---|---|
| Connectivity method | `Public access (allowed IP addresses)` |
| Allow public access from any Azure service | ✅ Check this |

> Also click **+ Add current client IP** to access it from your own machine for DB setup.

Click **Review + Create → Create**

> ⏱️ Takes ~5 minutes to provision.

### Copy Connection Details

> PostgreSQL Server → **Overview**

- 📋 Copy **Server name** → looks like `psql-banking-demo.postgres.database.azure.com`
- Save as **`DB_HOST`**

Full connection string format:
```
postgresql://bankingadmin:<password>@psql-banking-demo.postgres.database.azure.com:5432/bankingdb?sslmode=require
```

### Create the Database

> PostgreSQL Server → **Databases** → **+ Add**

| Field | Value |
|---|---|
| Database name | `bankingdb` |

Click **Save**

### Create KYC Table

> PostgreSQL Server → **Connect** (Cloud Shell opens with psql) OR use any PostgreSQL client (pgAdmin, DBeaver)

```sql
CREATE TABLE kyc_verifications (
  id              SERIAL PRIMARY KEY,
  user_id         VARCHAR(100) NOT NULL,
  document_name   VARCHAR(255) NOT NULL,
  blob_url        TEXT,
  status          VARCHAR(50)  DEFAULT 'pending',
  first_name      VARCHAR(100),
  last_name       VARCHAR(100),
  date_of_birth   VARCHAR(50),
  document_number VARCHAR(100),
  country         VARCHAR(100),
  confidence      FLOAT,
  processed_at    TIMESTAMP,
  created_at      TIMESTAMP    DEFAULT NOW()
);
```

---

## ⚡ Step 6 — Function App (Node.js KYC Processor)

### Create Function App

> Portal → **Create a resource** → search `Function App` → **Create**

**Basics tab:**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Function App name | `func-kyc-processor` *(globally unique)* |
| Runtime stack | `Node.js` |
| Version | `20 LTS` |
| Region | `East US` |
| Hosting option | `Consumption (Serverless)` |
| OS | `Linux` |

**Storage tab:**
- Select existing: `stbankingdemo`

**Networking tab:**
- Enable public access: `On`

Click **Review + Create → Create**

### Add Application Settings

> Function App → **Settings** → **Environment Variables** → **+ Add**

Add each row one by one:

| Name | Value |
|---|---|
| `STORAGE_CONNECTION_STRING` | *(from Step 2)* |
| `AZURE_AI_ENDPOINT` | *(from Step 3)* |
| `AZURE_AI_KEY` | *(from Step 3)* |
| `SERVICE_BUS_CONNECTION_STRING` | *(from Step 4)* |
| `SERVICE_BUS_QUEUE` | `kyc-notifications` |
| `DB_HOST` | `psql-banking-demo.postgres.database.azure.com` |
| `DB_PORT` | `5432` |
| `DB_NAME` | `bankingdb` |
| `DB_USER` | `bankingadmin` |
| `DB_PASSWORD` | *(your PostgreSQL password)* |

Click **Apply → Confirm**

### Create the Function

> Function App → **Functions** → **+ Create**

| Field | Value |
|---|---|
| Development environment | `Develop in portal` |
| Template | `Azure Blob Storage trigger` |
| New function name | `kycProcessor` |
| Path | `kyc-documents/{name}` |
| Storage account connection | `STORAGE_CONNECTION_STRING` |

Click **Create**

---

### `function.json`

> Function → **Code + Test** → select `function.json` from the file dropdown

Replace all contents with:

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

---

### `index.js`

> In **Code + Test** → select `index.js` from the file dropdown

Replace all contents with:

```javascript
const { DocumentAnalysisClient, AzureKeyCredential } = require("@azure/ai-form-recognizer");
const { ServiceBusClient } = require("@azure/service-bus");
const { Client } = require("pg");

module.exports = async function (context, myBlob) {
  const blobName = context.bindingData.name;
  context.log(`[kycProcessor] Triggered by blob: ${blobName} | Size: ${myBlob.length} bytes`);

  let extractedFields = {};

  // ── 1. OCR via Azure Document Intelligence ──────────────────────────────────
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
      context.log("[kycProcessor] OCR extracted:", extractedFields);
    }
  } catch (err) {
    context.log.error("[kycProcessor] OCR failed:", err.message);
  }

  // ── 2. Update PostgreSQL ─────────────────────────────────────────────────────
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

    // Extract user_id from blob name convention: "<userId>_<filename>"
    const userId = blobName.split("_")[0] || "unknown";

    const blobUrl = `https://${process.env.STORAGE_ACCOUNT_NAME}.blob.core.windows.net/kyc-documents/${blobName}`;

    await dbClient.query(
      `INSERT INTO kyc_verifications
         (user_id, document_name, blob_url, status, first_name, last_name,
          date_of_birth, document_number, country, confidence, processed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
       ON CONFLICT DO NOTHING`,
      [
        userId,
        blobName,
        blobUrl,
        extractedFields.firstName ? "verified" : "review_needed",
        extractedFields.firstName      || null,
        extractedFields.lastName       || null,
        extractedFields.dateOfBirth    || null,
        extractedFields.documentNumber || null,
        extractedFields.country        || null,
        extractedFields.confidence     || null,
      ]
    );

    context.log("[kycProcessor] DB record saved successfully.");
  } catch (err) {
    context.log.error("[kycProcessor] DB insert failed:", err.message);
  } finally {
    await dbClient.end();
  }

  // ── 3. Publish to Service Bus ────────────────────────────────────────────────
  try {
    const sbClient  = new ServiceBusClient(process.env.SERVICE_BUS_CONNECTION_STRING);
    const sender    = sbClient.createSender(process.env.SERVICE_BUS_QUEUE);

    const messageBody = {
      event:      "KYC_PROCESSED",
      blobName,
      status:     extractedFields.firstName ? "verified" : "review_needed",
      fields:     extractedFields,
      processedAt: new Date().toISOString(),
    };

    await sender.sendMessages({ body: JSON.stringify(messageBody) });
    await sender.close();
    await sbClient.close();

    context.log("[kycProcessor] Service Bus notification sent.");
  } catch (err) {
    context.log.error("[kycProcessor] Service Bus failed:", err.message);
  }
};
```

Click **Save**

---

### `package.json`

> In **Code + Test** → click **+ Add file** → name it `package.json`

```json
{
  "name": "kyc-processor",
  "version": "1.0.0",
  "description": "Azure Function — KYC OCR processor",
  "main": "index.js",
  "dependencies": {
    "@azure/ai-form-recognizer": "^5.0.0",
    "@azure/service-bus": "^7.9.0",
    "pg": "^8.11.0"
  }
}
```

Click **Save**

> ⚠️ After saving `package.json`, go to **Function App → Console** (under Development Tools) and run:
> ```
> cd /home/site/wwwroot/kycProcessor && npm install
> ```
> This installs the Node.js packages inside the function.

---

## 🌐 Step 7 — App Service (Node.js Banking App)

### Create App Service Plan

> Portal → **Create a resource** → search `App Service Plan` → **Create**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Name | `asp-banking-demo` |
| OS | `Linux` |
| Region | `East US` |
| Pricing tier | `Basic B1` *(Free F1 doesn't support always-on; B1 needed for Node.js stability)* |

Click **Review + Create → Create**

### Create Web App

> Portal → **Create a resource** → search `Web App` → **Create**

**Basics tab:**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Name | `app-banking-demo` *(globally unique)* |
| Publish | `Code` |
| Runtime stack | `Node 20 LTS` |
| OS | `Linux` |
| Region | `East US` |
| App Service Plan | `asp-banking-demo` |

**Networking tab:** Enable public access: `On`

Click **Review + Create → Create**

### Add App Settings

> Web App → **Settings** → **Environment Variables** → **+ Add**

| Name | Value |
|---|---|
| `STORAGE_CONNECTION_STRING` | *(from Step 2)* |
| `STORAGE_CONTAINER` | `kyc-documents` |
| `DB_HOST` | `psql-banking-demo.postgres.database.azure.com` |
| `DB_PORT` | `5432` |
| `DB_NAME` | `bankingdb` |
| `DB_USER` | `bankingadmin` |
| `DB_PASSWORD` | *(your PostgreSQL password)* |
| `NODE_ENV` | `production` |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `true` |

Click **Apply → Confirm**

### Deploy Node.js App

> Web App → **Deployment** → **Deployment Center**

**Option A — GitHub (recommended):**
- Source: `GitHub`
- Sign in → select repo, branch
- Runtime: `Node 20 LTS`
- Click **Save** — auto-deploys on every push

**Option B — ZIP Deploy:**
- Zip your app: make sure `package.json` is at root
- Web App → **Deployment** → **Advanced Tools (Kudu)** → **Go**
- Kudu → **Tools** → **Zip Push Deploy**
- Drag and drop your `.zip`

> 💡 The Node.js app should use the `@azure/storage-blob` SDK to upload files directly to `kyc-documents` container using `STORAGE_CONNECTION_STRING`.

### Node.js Upload Snippet (for your banking app)

Add this to your Node.js app's upload route:

```javascript
const { BlobServiceClient } = require("@azure/storage-blob");

async function uploadKycDocument(userId, fileBuffer, originalName) {
  const blobServiceClient = BlobServiceClient.fromConnectionString(
    process.env.STORAGE_CONNECTION_STRING
  );
  const containerClient = blobServiceClient.getContainerClient(
    process.env.STORAGE_CONTAINER
  );

  // Naming convention: "<userId>_<originalFileName>" — Function reads userId from this
  const blobName = `${userId}_${Date.now()}_${originalName}`;
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  await blockBlobClient.uploadData(fileBuffer, {
    blobHTTPHeaders: { blobContentType: "application/octet-stream" },
  });

  return blobName;
}
```

---

## 📧 Step 8 — Email Notification via Logic App

> Portal → **Create a resource** → search `Logic App` → **Create**

| Field | Value |
|---|---|
| Resource group | `rg-banking-demo` |
| Name | `logic-kyc-notify` |
| Region | `East US` |
| Plan type | `Consumption` |

Click **Review + Create → Create**

### Build the Workflow

> Logic App → **Logic App Designer**

**Trigger:**
- Search: `Service Bus`
- Select: **"When a message is received in a queue (auto-complete)"**
- Connection name: `sb-connection` → paste `SERVICE_BUS_CONNECTION_STRING`
- Queue: `kyc-notifications`
- Interval: `1 Minute`

**Action 1 — Decode message body:**
- **+ New Step** → **Variables → Initialize variable**
- Name: `kycPayload` | Type: `String`
- Value *(expression tab)*: `base64ToString(triggerBody()?['ContentData'])`

**Action 2 — Send email:**
- **+ New Step** → Search `Outlook` → **Send an email (V2)**
- Sign in with your Microsoft account
- **To:** your email
- **Subject:** `KYC Verification Update — @{variables('kycPayload')}`
- **Body:**
  ```
  A KYC document has been processed.

  Details:
  @{variables('kycPayload')}
  ```

Click **Save**

---

## ✅ Step 9 — End-to-End Test

1. Open your banking web app → log in as a user → upload an ID document
2. **Storage Account → Containers → `kyc-documents`** — confirm blob appears
3. **Function App → `kycProcessor` → Monitor** — confirm trigger fired; check logs for extracted OCR fields
4. **PostgreSQL → Connect** → run:
   ```sql
   SELECT * FROM kyc_verifications ORDER BY created_at DESC LIMIT 5;
   ```
   Confirm a new row with extracted fields and status
5. **Service Bus → Queues → `kyc-notifications` → Service Bus Explorer** — confirm message
6. Check **email inbox** — Logic App notification arrives within ~1–2 minutes

---

## 📌 Resources & Keys Summary

| Resource | Name | Key/Config to Save |
|---|---|---|
| Resource Group | `rg-banking-demo` | — |
| Storage Account | `stbankingdemo` | `STORAGE_CONNECTION_STRING` |
| Blob Container | `kyc-documents` | — |
| Document Intelligence | `ai-banking-demo` | `AZURE_AI_KEY`, `AZURE_AI_ENDPOINT` |
| Service Bus | `sb-banking-demo` | `SERVICE_BUS_CONNECTION_STRING` |
| Service Bus Queue | `kyc-notifications` | — |
| PostgreSQL Server | `psql-banking-demo` | `DB_HOST`, `DB_USER`, `DB_PASSWORD` |
| PostgreSQL Database | `bankingdb` | Table: `kyc_verifications` |
| Function App | `func-kyc-processor` | Node.js 20, all env vars set |
| App Service Plan | `asp-banking-demo` | Linux, Basic B1 |
| Web App | `app-banking-demo` | Node.js 20 LTS |
| Logic App | `logic-kyc-notify` | Service Bus → Email |

---

## 🔐 Post-Demo: Hardening Checklist

- [ ] Enable **HTTPS Only** on App Service (`TLS/SSL Settings → HTTPS Only: On`)
- [ ] Move all secrets to **Azure Key Vault** — reference via Managed Identity (no passwords in env vars)
- [ ] Set blob container to **Private** — access via SAS tokens or Managed Identity
- [ ] Add **firewall rules** to PostgreSQL — remove "Allow all Azure services", allow only App Service and Function App outbound IPs
- [ ] Move resources into a **VNet** with subnet delegation
- [ ] Add **Private Endpoints** for Storage, Service Bus, PostgreSQL, and AI services
- [ ] Enable **Azure AD auth** on the Web App
- [ ] Add **API Management** in front of Function App HTTP endpoints
- [ ] Enable **Diagnostic Settings** → route to Log Analytics Workspace

---

## 🧹 Cleanup

> Portal → **Resource Groups** → `rg-banking-demo` → **Delete Resource Group**

Type `rg-banking-demo` to confirm → Click **Delete**

Deletes all resources in one shot.

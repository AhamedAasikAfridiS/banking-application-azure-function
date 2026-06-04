# 🔧 Azure Function - KYC OCR Processor (Detailed Setup)

This guide provides the complete Azure Function code and configuration for OCR-based KYC verification.

## File Structure

```
kycProcessor/
├── index.js              # Main function code
├── function.json         # Function configuration & bindings
└── package.json         # Dependencies
```

---

## 1. function.json

This file configures the blob trigger binding.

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

**What it does:**
- Triggers when file uploaded to `kyc-documents` container
- Passes binary file data to `myBlob` parameter
- Uses `STORAGE_CONNECTION_STRING` env var

---

## 2. package.json

```json
{
  "name": "kyc-processor",
  "version": "1.0.0",
  "description": "Azure Function - KYC OCR Processor",
  "main": "index.js",
  "dependencies": {
    "@azure/ai-form-recognizer": "^5.0.0",
    "@azure/service-bus": "^7.9.0",
    "pg": "^8.11.0"
  }
}
```

**Install via Azure Portal:**
> Function App → Development Tools → Console
```bash
cd /home/site/wwwroot/kycProcessor
npm install
```

---

## 3. index.js - Complete Implementation

```javascript
const { DocumentAnalysisClient, AzureKeyCredential } = require("@azure/ai-form-recognizer");
const { ServiceBusClient } = require("@azure/service-bus");
const { Client } = require("pg");

module.exports = async function (context, myBlob) {
  const blobName = context.bindingData.name;
  context.log(`
╔════════════════════════════════════════════════╗
║  🔄 KYC Processor Started                      ║
║  Document: ${blobName}
║  Size: ${myBlob.length} bytes
╚════════════════════════════════════════════════╝
  `);

  let extractedFields = {};
  let isVerified = false;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // STEP 1: OCR Processing via Azure Document Intelligence
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  context.log("📸 STEP 1: Starting OCR Analysis...");
  
  try {
    // Initialize AI client
    const aiClient = new DocumentAnalysisClient(
      process.env.AZURE_AI_ENDPOINT,
      new AzureKeyCredential(process.env.AZURE_AI_KEY)
    );

    context.log("🔑 Connecting to Azure AI Document Intelligence...");
    context.log(`   Endpoint: ${process.env.AZURE_AI_ENDPOINT}`);

    // Analyze document
    const poller = await aiClient.beginAnalyzeDocument(
      "prebuilt-idDocument",  // Built-in model for ID documents
      Buffer.from(myBlob),
      { locale: "en-US" }
    );

    context.log("⏳ Waiting for OCR analysis to complete...");
    const result = await poller.pollUntilDone();

    // Extract fields
    if (result.documents && result.documents.length > 0) {
      const doc = result.documents[0];
      
      extractedFields = {
        firstName:      doc.fields.FirstName?.value      || null,
        lastName:       doc.fields.LastName?.value       || null,
        dateOfBirth:    doc.fields.DateOfBirth?.value    || null,
        documentNumber: doc.fields.DocumentNumber?.value || null,
        country:        doc.fields.CountryRegion?.value  || null,
        confidence:     doc.confidence                   || null,
        documentType:   doc.docType                       || "unknown",
      };

      isVerified = doc.confidence > 0.9;

      context.log(`✅ OCR SUCCESS`);
      context.log(`   Document Type: ${extractedFields.documentType}`);
      context.log(`   First Name: ${extractedFields.firstName}`);
      context.log(`   Last Name: ${extractedFields.lastName}`);
      context.log(`   Country: ${extractedFields.country}`);
      context.log(`   Confidence: ${(extractedFields.confidence * 100).toFixed(2)}%`);
      context.log(`   Status: ${isVerified ? '✅ VERIFIED' : '⚠️ REVIEW NEEDED'}`);
    } else {
      context.log("⚠️  No documents found in image");
      extractedFields = { error: "No document detected" };
    }
  } catch (err) {
    context.log.error(`❌ OCR FAILED: ${err.message}`);
    context.log.error(`   Stack: ${err.stack}`);
    extractedFields = { error: err.message };
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // STEP 2: Save Results to PostgreSQL
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  context.log("💾 STEP 2: Saving to Database...");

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
    context.log("✅ Connected to PostgreSQL");

    // Extract user ID from blob name: "userId_timestamp_filename"
    const userId = blobName.split("_")[0] || "unknown";
    const blobUrl = `https://${process.env.STORAGE_ACCOUNT_NAME || "stbankingdemo"}.blob.core.windows.net/kyc-documents/${blobName}`;

    // Determine status
    let status = "pending";
    if (extractedFields.firstName && extractedFields.lastName && extractedFields.confidence > 0.85) {
      status = "verified";
    } else if (extractedFields.firstName) {
      status = "review_needed";
    } else {
      status = "failed";
    }

    context.log(`📊 Database Insert:`);
    context.log(`   User ID: ${userId}`);
    context.log(`   Document: ${blobName}`);
    context.log(`   Status: ${status}`);
    context.log(`   URL: ${blobUrl}`);

    // Insert into database
    const result = await dbClient.query(
      `INSERT INTO kyc_verifications
       (user_id, document_name, blob_url, status, first_name, last_name,
        date_of_birth, document_number, country, confidence, processed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [
        userId,
        blobName,
        blobUrl,
        status,
        extractedFields.firstName      || null,
        extractedFields.lastName       || null,
        extractedFields.dateOfBirth    || null,
        extractedFields.documentNumber || null,
        extractedFields.country        || null,
        extractedFields.confidence     || null,
      ]
    );

    context.log(`✅ Database Record Saved`);
    if (result.rows.length > 0) {
      context.log(`   Record ID: ${result.rows[0].id}`);
    }

  } catch (err) {
    context.log.error(`❌ DATABASE ERROR: ${err.message}`);
    context.log.error(`   Details: ${err.detail || err.hint}`);
  } finally {
    await dbClient.end();
    context.log("✅ Database connection closed");
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // STEP 3: Send Notification via Service Bus
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  context.log("📨 STEP 3: Sending Service Bus Notification...");

  try {
    const sbClient = new ServiceBusClient(process.env.SERVICE_BUS_CONNECTION_STRING);
    const sender = sbClient.createSender(process.env.SERVICE_BUS_QUEUE);

    const messageBody = {
      event:              "KYC_PROCESSED",
      blobName:           blobName,
      status:             extractedFields.firstName ? "verified" : "pending",
      extractedFields:    extractedFields,
      processedAt:        new Date().toISOString(),
      confidence:         extractedFields.confidence,
    };

    context.log(`📬 Message Content:`);
    context.log(`   Event: ${messageBody.event}`);
    context.log(`   Status: ${messageBody.status}`);
    context.log(`   Timestamp: ${messageBody.processedAt}`);

    // Send message
    await sender.sendMessages({
      body: JSON.stringify(messageBody),
      contentType: "application/json",
    });

    context.log(`✅ Service Bus Notification Sent`);
    context.log(`   Queue: ${process.env.SERVICE_BUS_QUEUE}`);
    context.log(`   Message ID: ${messageBody.event}`);

    await sender.close();
    await sbClient.close();

  } catch (err) {
    context.log.error(`❌ SERVICE BUS ERROR: ${err.message}`);
    context.log.error(`   Connection: ${process.env.SERVICE_BUS_CONNECTION_STRING ? "✓" : "✗"}`);
  }

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // COMPLETION
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  context.log(`
╔════════════════════════════════════════════════╗
║  ✅ KYC Processor Completed                    ║
║  Document: ${blobName}
║  Status: ${isVerified ? '✅ VERIFIED' : '⚠️ PENDING'}
║  Extracted Fields: ${Object.keys(extractedFields).length}
╚════════════════════════════════════════════════╝
  `);
};
```

---

## Configuration Checklist

### ✅ Environment Variables Required

| Variable | Example | Where to Get |
|----------|---------|-------------|
| `STORAGE_CONNECTION_STRING` | `DefaultEndpoints...` | Storage Account → Access Keys |
| `AZURE_AI_ENDPOINT` | `https://ai-demo.cognitiveservices.azure.com/` | AI Service → Keys & Endpoint |
| `AZURE_AI_KEY` | `xxx123xxx` | AI Service → Keys & Endpoint |
| `SERVICE_BUS_CONNECTION_STRING` | `Endpoint=sb://...` | Service Bus → Shared Access Policies |
| `SERVICE_BUS_QUEUE` | `kyc-notifications` | Service Bus → Queues |
| `DB_HOST` | `psql-demo.postgres.database.azure.com` | PostgreSQL → Overview |
| `DB_PORT` | `5432` | (Always 5432) |
| `DB_NAME` | `bankingdb` | PostgreSQL → Databases |
| `DB_USER` | `bankingadmin` | Set during PostgreSQL creation |
| `DB_PASSWORD` | `YourPassword123!` | Set during PostgreSQL creation |

### ✅ Function Bindings

```json
{
  "bindings": [
    {
      "name": "myBlob",
      "type": "blobTrigger",
      "direction": "in",
      "path": "kyc-documents/{name}",      // ← Trigger path
      "connection": "STORAGE_CONNECTION_STRING"
    }
  ]
}
```

---

## How It Works

```
1. User uploads document to App Service
   ↓
2. App Service saves to Blob Storage (kyc-documents container)
   ↓
3. Blob trigger fires → Azure Function starts
   ↓
4. Function receives binary file as myBlob parameter
   ↓
5. Function calls Azure AI Document Intelligence
   ↓
6. AI extracts: FirstName, LastName, DOB, DocNumber, Country, Confidence
   ↓
7. Function saves to PostgreSQL with extracted data
   ↓
8. Function sends message to Service Bus queue
   ↓
9. Service Bus message triggers Logic App
   ↓
10. Logic App sends email notification to user
```

---

## Testing the Function Manually

### Option 1: Upload Document via App

1. Register on app: `https://app-banking-demo.azurewebsites.net`
2. Login
3. Upload ID document
4. Check Function logs

### Option 2: Upload Direct to Blob (for testing)

1. Go to Storage Account → Containers → kyc-documents
2. Upload a test image manually
3. Check Function App → Monitor

### Option 3: Test Function via Portal

1. Go to Function App → kycProcessor → Code + Test
2. Click "Test/Run"
3. Set body to binary file
4. Click "Run"

---

## Monitoring & Debugging

### View Logs

> Function App → **kycProcessor** → **Monitor**

Look for:
- ✅ "OCR SUCCESS"
- ✅ "Database Record Saved"
- ✅ "Service Bus Notification Sent"

Or:

> Function App → **Logs** → **Application Insights**

```kusto
// Query: Find function executions
traces
| where operation_Name == "kycProcessor"
| order by timestamp desc
| take 10
```

### Common Errors

| Error | Solution |
|-------|----------|
| `Cannot read property 'value' of undefined` | Document not detected or wrong type |
| `SSL: CERTIFICATE_VERIFY_FAILED` | PostgreSQL SSL issue - check connection string |
| `Service Bus error` | Check connection string format |
| `403 AI Forbidden` | Verify AI endpoint & key are correct |

---

## Performance Notes

- **Function Timeout:** 5 minutes (default for Consumption plan)
- **OCR Processing:** ~2-5 seconds per document
- **Database Insert:** ~200ms
- **Service Bus Send:** ~100ms
- **Total Time:** ~5 seconds per document

---

## Scaling Considerations

For high-volume processing:
- Use Durable Functions for orchestration
- Batch multiple files
- Consider App Service Plan (higher timeout)
- Add Application Insights for monitoring
- Implement retry logic with exponential backoff

---

**Azure Function Ready! 🚀**

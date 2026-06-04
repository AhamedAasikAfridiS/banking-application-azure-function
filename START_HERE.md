# 🚀 Azure Banking KYC Demo - Complete Getting Started Guide

**Everything you need to deploy a banking app with KYC verification on Azure - from scratch to production demo**

---

## 📖 Documentation Index

### 🎯 Start Here (Pick Your Path)

**I'm a beginner, guide me step-by-step:**
→ Read: [DEMO_README.md](DEMO_README.md) - Complete setup from zero to working app

**I'm in a hurry:**
→ Read: [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Checklist-based setup (60 min)

**I want to understand the architecture:**
→ Read: [Appservice_servicebus_azurefunctions.md](Appservice_servicebus_azurefunctions.md) - Full infrastructure guide

**I need to deploy the application code:**
→ Read: [MINIMAL_APP_EXAMPLE.md](MINIMAL_APP_EXAMPLE.md) - Ready-to-deploy app

**I need to setup the Azure Function (OCR):**
→ Read: [AZURE_FUNCTION_SETUP.md](AZURE_FUNCTION_SETUP.md) - Complete Function code

---

## 🎓 Learning Path

### Level 1: Understand the Flow (5 minutes)
```
1. User uploads document to Web App
   ↓ (via Azure Blob Storage)
2. Blob triggers Azure Function automatically
   ↓ (on document upload)
3. Azure Function performs OCR using AI
   ↓ (Document Intelligence)
4. Function saves extracted data to PostgreSQL
   ↓ (User/KYC tables)
5. Function sends notification via Service Bus
   ↓ (Email queue)
6. Dashboard shows KYC status to user
```

### Level 2: Understand Azure Services (10 minutes)

| Service | What It Does | In Your App |
|---------|-------------|------------|
| **App Service** | Hosts your Node.js web app | Where users upload docs |
| **Blob Storage** | Cloud file storage | Stores uploaded ID documents |
| **Azure Function** | Serverless code execution | Triggered when blob uploaded |
| **Document Intelligence** | OCR/AI processing | Extracts KYC data from images |
| **Service Bus** | Message queue | Holds notifications for processing |
| **PostgreSQL** | Database | Stores users & KYC records |

### Level 3: Build & Deploy (60 minutes)
- Follow [QUICK_REFERENCE.md](QUICK_REFERENCE.md) checklist
- Create all Azure resources
- Deploy the application
- Run end-to-end test

### Level 4: Production Hardening (2-3 hours)
- Add HTTPS/SSL
- Set up Key Vault for secrets
- Configure Private Endpoints
- Add monitoring & alerts
- Implement proper error handling

---

## 🛠️ What You'll Build

### User Experience
```
👤 User
  ↓
 📝 Register/Login
  ↓
 🏠 Dashboard
  ↓
 📄 Upload ID Document
  ↓
 ⏳ Processing Status
  ↓
 ✅ KYC Verified - View Results
```

### System Architecture
```
┌─────────────────────────────────────────────────┐
│           User Web Browser                       │
└────────────────┬────────────────────────────────┘
                 │
         ┌───────▼──────────────┐
         │   App Service        │ Node.js/Express
         │ Hosts Web App        │
         └───────┬──────────────┘
                 │
         ┌───────▼──────────────┐
         │  Blob Storage        │ kyc-documents/
         │  Document Upload     │
         └───────┬──────────────┘
                 │
         ┌───────▼──────────────┐
         │  Azure Function      │ 🔴 Trigger on Upload
         │ kycProcessor         │
         └┬───────┬──────────┬──┘
          │       │          │
    ┌─────▼──┐ ┌──▼──┐  ┌───▼────┐
    │Document│ │ DB  │  │Service │
    │Intel   │ │Post │  │Bus     │
    │(OCR)   │ │gres │  │(Email) │
    └────────┘ └─────┘  └────────┘
```

---

## ✅ Quick Verification Checklist

By the end of setup, you should be able to:

- [ ] Access web app at `https://app-banking-demo.azurewebsites.net`
- [ ] Register new account
- [ ] Login with credentials
- [ ] Upload ID document (JPG/PNG/PDF)
- [ ] See "Processing..." message
- [ ] Azure Function automatically triggers
- [ ] Function performs OCR and extracts data
- [ ] Database updates with extracted KYC info
- [ ] Service Bus sends notification message
- [ ] Dashboard shows KYC status & extracted data

---

## 📚 Documentation Files

### 🎯 Getting Started
- **[DEMO_README.md](DEMO_README.md)** - Start here! Complete step-by-step guide from empty Azure portal to working app
- **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - Fast checklist-based setup (60 min)

### 🏗️ Architecture & Setup
- **[Appservice_servicebus_azurefunctions.md](Appservice_servicebus_azurefunctions.md)** - Detailed Azure infrastructure guide
- **[AZURE_FUNCTION_SETUP.md](AZURE_FUNCTION_SETUP.md)** - Azure Function code & configuration

### 💻 Application Code
- **[MINIMAL_APP_EXAMPLE.md](MINIMAL_APP_EXAMPLE.md)** - Full sample Node.js app (ready to deploy)
- **[README.md](README.md)** - Main project documentation
- **[API.md](API.md)** - Complete API reference

### 🚀 Deployment
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Production deployment guide
- **[DEVELOPMENT.md](DEVELOPMENT.md)** - Local development setup

---

## 🎬 Getting Started (5 Steps)

### 1️⃣ Choose Your Starting Point
- **Beginner?** → Read [DEMO_README.md](DEMO_README.md)
- **In a hurry?** → Use [QUICK_REFERENCE.md](QUICK_REFERENCE.md)
- **Want sample code?** → Copy from [MINIMAL_APP_EXAMPLE.md](MINIMAL_APP_EXAMPLE.md)

### 2️⃣ Create Azure Resources (30 min)
Follow the step-by-step guide to create:
- ✓ Resource Group
- ✓ Storage Account
- ✓ PostgreSQL Database
- ✓ Azure AI Service
- ✓ Service Bus
- ✓ App Service Plan
- ✓ App Service

### 3️⃣ Setup Azure Function (15 min)
Deploy the OCR processor:
- ✓ Create Function App
- ✓ Add blob trigger
- ✓ Deploy function code (from [AZURE_FUNCTION_SETUP.md](AZURE_FUNCTION_SETUP.md))
- ✓ Configure environment variables

### 4️⃣ Deploy Application (10 min)
Deploy your web app:
- ✓ Prepare code
- ✓ Create ZIP file
- ✓ Upload to App Service
- ✓ Set environment variables

### 5️⃣ Test End-to-End (5 min)
Verify everything works:
- ✓ Register account
- ✓ Upload document
- ✓ Check Function logs
- ✓ View KYC results

---

## 🔧 Quick Command Reference

### Deploying from Code
```bash
# 1. Install dependencies
npm install
cd client && npm install && cd ..

# 2. Build frontend
npm run build

# 3. Create deployment package
zip -r app.zip server client/dist package.json -x "node_modules/*"

# 4. Deploy to Azure (via Portal or CLI)
az webapp deployment source config-zip \
  --resource-group rg-banking-demo \
  --name app-banking-demo \
  --src app.zip
```

### Local Testing
```bash
# 1. Configure .env file
cp .env.example .env
# Edit with your Azure credentials

# 2. Install & run
npm install
npm run dev

# 3. Access app
# Frontend: http://localhost:5173
# Backend: http://localhost:5000
```

### Viewing Azure Function Logs
```bash
# Via Azure Portal
Portal → Function App → kycProcessor → Monitor

# Via CLI
az functionapp log tail \
  --resource-group rg-banking-demo \
  --name func-kyc-processor
```

---

## 📊 Resource Requirements

### Storage
- **Blob Storage:** ~10GB initially ($0.018/GB)
- **PostgreSQL:** ~20GB disk ($50/month)
- **Function Storage:** ~1GB ($0.50/GB)

### Compute
- **App Service B1:** ~$50/month
- **Function Consumption:** Pay per execution (~$0-1/month demo)

### Networking
- **No extra networking costs** (public endpoints)

**Total Monthly Cost (Demo):** ~$100-150/month

---

## 🆘 Getting Help

### Troubleshooting
1. Check [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Troubleshooting section
2. Review [DEMO_README.md](DEMO_README.md) - Has detailed error solutions
3. Check Azure Portal logs:
   - App Service → Log Stream
   - Function App → Monitor
   - PostgreSQL → Logs

### Common Issues
| Issue | Solution |
|-------|----------|
| Function not triggering | Verify blob path in function.json matches container name |
| Upload fails | Check STORAGE_CONNECTION_STRING in App Settings |
| OCR returns no data | Ensure AI key is correct and document is clear |
| DB connection error | Verify PostgreSQL firewall allows "Allow Azure services" |

---

## 🚀 Next Steps After Demo

### Week 1: Understand
- [ ] Complete the demo deployment
- [ ] Test all features end-to-end
- [ ] Review Azure Function logs
- [ ] Check database records

### Week 2: Secure
- [ ] Enable HTTPS (SSL certificates)
- [ ] Move secrets to Azure Key Vault
- [ ] Set up firewall rules
- [ ] Enable managed identity

### Week 3: Monitor
- [ ] Setup Application Insights
- [ ] Configure alerts for errors
- [ ] Add custom logging
- [ ] Track KYC processing metrics

### Week 4: Optimize
- [ ] Review Azure pricing
- [ ] Setup auto-scaling
- [ ] Optimize database queries
- [ ] Add CDN for static assets

---

## 📖 Recommended Reading Order

**For First-Time Setup:**
1. This file (you're reading it!)
2. [DEMO_README.md](DEMO_README.md) - Complete walkthrough
3. [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Keep for reference
4. [MINIMAL_APP_EXAMPLE.md](MINIMAL_APP_EXAMPLE.md) - Sample code

**For Development:**
1. [README.md](README.md) - Project structure
2. [DEVELOPMENT.md](DEVELOPMENT.md) - Local dev setup
3. [API.md](API.md) - API endpoints

**For Production:**
1. [DEPLOYMENT.md](DEPLOYMENT.md) - Production setup
2. [Appservice_servicebus_azurefunctions.md](Appservice_servicebus_azurefunctions.md) - Infrastructure hardening
3. [AZURE_FUNCTION_SETUP.md](AZURE_FUNCTION_SETUP.md) - Function optimization

---

## 🎓 Key Concepts to Understand

### Blob Trigger
When a file is uploaded to Azure Blob Storage, it automatically triggers your Azure Function.

### OCR (Optical Character Recognition)
Azure Document Intelligence reads text and data from images (like ID documents).

### Serverless (FaaS)
Azure Functions run only when triggered - you don't manage servers.

### Service Bus
A message queue system that holds messages for asynchronous processing (like emails).

### PostgreSQL Flexible Server
A managed database service - you just connect and query.

---

## ⏱️ Estimated Timeline

| Task | Time | Difficulty |
|------|------|------------|
| Create Azure Resources | 30 min | Easy |
| Setup Azure Function | 15 min | Easy |
| Deploy Web App | 10 min | Easy |
| Test & Verify | 5 min | Easy |
| **Total Demo** | **60 min** | **Beginner** |
| Security Hardening | 2-3 hours | Intermediate |
| Production Migration | 4-6 hours | Advanced |

---

## 🎉 Success Criteria

You'll know it's working when:

✅ You can register & login  
✅ You can upload a document  
✅ Function automatically processes it  
✅ Azure AI extracts KYC data  
✅ Database stores the results  
✅ Dashboard shows extracted data  
✅ Service Bus sends notification message  

---

## 📞 Support Resources

- **Azure Docs:** https://docs.microsoft.com/azure/
- **GitHub Issues:** Create issue in repo
- **Stack Overflow:** Tag `azure`, `azure-functions`, `postgresql`
- **Microsoft Learn:** Free Azure training at https://learn.microsoft.com/

---

## 🔐 Security Notes

**This Demo Has:**
- ❌ No HTTPS (Portal allows HTTP)
- ❌ Public access (no firewall)
- ❌ Passwords in environment variables
- ❌ No database encryption
- ❌ No API authentication

**Before Production, Add:**
- ✅ HTTPS & SSL certificates
- ✅ Private Endpoints & VNet delegation
- ✅ Azure Key Vault for secrets
- ✅ Azure AD authentication
- ✅ Firewall rules
- ✅ Database encryption
- ✅ API rate limiting
- ✅ Monitoring & alerts

---

## 📝 Quick Setup Command

```bash
# Coming soon: Automated setup script
# For now, follow DEMO_README.md step-by-step
```

---

## 🏁 You're Ready!

**Pick one of these to get started:**

1. **Full Walkthrough?** → [DEMO_README.md](DEMO_README.md)
2. **Fastest Route?** → [QUICK_REFERENCE.md](QUICK_REFERENCE.md)
3. **Code Sample?** → [MINIMAL_APP_EXAMPLE.md](MINIMAL_APP_EXAMPLE.md)

---

**Status: ✅ Ready for Demo**  
**Duration: ~60 minutes**  
**Level: Beginner-Friendly**

---

**Questions?** Check the troubleshooting section in [DEMO_README.md](DEMO_README.md)

**Let's build! 🚀**

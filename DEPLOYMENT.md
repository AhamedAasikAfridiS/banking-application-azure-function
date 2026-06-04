# Deployment Guide - Apex Banking KYC Application

Complete step-by-step guide to deploy your Node.js + React application to Azure App Service.

## Prerequisites

✅ All Azure resources created (from Appservice_servicebus_azurefunctions.md):
- Resource Group: `rg-banking-demo`
- Storage Account: `stbankingdemo`
- Document Intelligence: `ai-banking-demo`
- Service Bus: `sb-banking-demo`
- PostgreSQL: `psql-banking-demo`
- Function App: `func-kyc-processor`
- App Service: `app-banking-demo`

✅ GitHub repository created with code pushed

## Deployment Methods

### Method 1: GitHub Actions (Recommended - Fully Automated)

#### Step 1: Create Azure Service Principal

```bash
# Login to Azure CLI
az login

# Create service principal
az ad sp create-for-rbac --name "apex-banking-sp" \
  --role "Contributor" \
  --scopes "/subscriptions/{SUBSCRIPTION_ID}"

# Output will include:
# {
#   "clientId": "...",
#   "clientSecret": "...",
#   "subscriptionId": "...",
#   "tenantId": "..."
# }
```

#### Step 2: Get Azure Publish Profile

> Azure Portal → App Service (app-banking-demo) → **Download publish profile**
> (Click the button at the top right)

#### Step 3: Add GitHub Secrets

> GitHub Repo → **Settings** → **Secrets and variables** → **Actions**

Add these secrets:

| Secret Name | Value |
|---|---|
| `AZURE_PUBLISH_PROFILE` | *(Content of downloaded publish profile)* |
| `DB_HOST` | `psql-banking-demo.postgres.database.azure.com` |
| `DB_USER` | `bankingadmin` |
| `DB_PASSWORD` | *(Your PostgreSQL password)* |
| `DB_NAME` | `bankingdb` |
| `STORAGE_CONNECTION_STRING` | *(From Step 2 of main guide)* |
| `AZURE_AI_ENDPOINT` | *(From Step 3 of main guide)* |
| `AZURE_AI_KEY` | *(From Step 3 of main guide)* |
| `SERVICE_BUS_CONNECTION_STRING` | *(From Step 4 of main guide)* |
| `SESSION_SECRET` | *(Generate: `openssl rand -hex 32`)* |

#### Step 4: Configure App Service Settings

> App Service (app-banking-demo) → **Settings** → **Environment Variables**

Add same variables as GitHub secrets (copy/paste from GitHub to Azure)

#### Step 5: Deploy

```bash
git add .
git commit -m "Deploy to Azure"
git push origin main  # or your branch
```

✅ GitHub Actions automatically:
1. Installs dependencies
2. Builds React frontend
3. Creates deployment package
4. Deploys to Azure App Service
5. Restarts Node.js process

Check deployment status:
> GitHub Repo → **Actions** → See running workflow

### Method 2: Azure CLI (Manual)

#### Step 1: Build Application

```bash
# Install dependencies
npm install
cd client && npm install && cd ..

# Build frontend
npm run build
```

#### Step 2: Create Deployment Package

```bash
# Create deployment directory
mkdir deployment
cp -r server deployment/
cp -r client/dist deployment/client/
cp package.json deployment/

# Install production dependencies
cd deployment
npm ci --omit=dev
cd ..

# Create ZIP file
zip -r app.zip deployment/ -x "deployment/node_modules/*"
```

#### Step 3: Deploy via Azure CLI

```bash
# Login to Azure
az login

# Deploy ZIP
az webapp deployment source config-zip \
  --resource-group rg-banking-demo \
  --name app-banking-demo \
  --src app.zip

# Check deployment status
az webapp deployment list-publishing-credentials \
  --resource-group rg-banking-demo \
  --name app-banking-demo
```

#### Step 4: Set Environment Variables

```bash
# Set each variable individually
az webapp config appsettings set \
  --resource-group rg-banking-demo \
  --name app-banking-demo \
  --settings \
    WEBSITES_PORT=5000 \
    NODE_ENV=production \
    DB_HOST="psql-banking-demo.postgres.database.azure.com" \
    DB_USER="bankingadmin" \
    DB_PASSWORD="your_password" \
    DB_NAME="bankingdb" \
    STORAGE_CONNECTION_STRING="your_connection_string" \
    AZURE_AI_ENDPOINT="https://ai-banking-demo.cognitiveservices.azure.com/" \
    AZURE_AI_KEY="your_key" \
    SERVICE_BUS_CONNECTION_STRING="your_connection_string" \
    SESSION_SECRET="generated_secret"
```

### Method 3: Visual Studio Code (Azure Tools Extension)

#### Step 1: Install Azure Tools

> VS Code → Extensions → Search "Azure App Service" → Install

#### Step 2: Login to Azure

> Command Palette (Ctrl+Shift+P) → "Azure: Sign In" → Follow prompts

#### Step 3: Deploy

> VS Code Explorer → Azure → App Services → Right-click app-banking-demo → "Deploy to Web App"

## Post-Deployment Verification

### 1. Check Application Status

```bash
# Get the app URL
az webapp show --resource-group rg-banking-demo --name app-banking-demo --query defaultHostName

# Test health endpoint
curl https://app-banking-demo.azurewebsites.net/api/health
```

### 2. View Application Logs

> Azure Portal → App Service → **Logs** → **Application Insights**

Or via CLI:
```bash
az webapp log tail --resource-group rg-banking-demo --name app-banking-demo
```

### 3. Test Application Flow

1. **Register User**
   - Visit https://app-banking-demo.azurewebsites.net
   - Create test account

2. **Upload Document**
   - Upload ID document (JPG/PNG/PDF)
   - Verify upload appears in Storage Account

3. **Check Processing**
   - Go to Function App logs
   - Verify `kycProcessor` was triggered
   - Check PostgreSQL for KYC record:
     ```bash
     psql -h psql-banking-demo.postgres.database.azure.com -U bankingadmin -d bankingdb
     SELECT * FROM kyc_verifications ORDER BY created_at DESC LIMIT 5;
     ```

4. **Verify Notifications**
   - Check Service Bus queue for message
   - Check email for Logic App notification

## Troubleshooting

### Application not starting

```bash
# Check application logs
az webapp log show --resource-group rg-banking-demo --name app-banking-demo

# Check deployment logs
az webapp deployment log show --resource-group rg-banking-demo --name app-banking-demo
```

### Database connection errors

```bash
# Verify connection string
az webapp config appsettings list --resource-group rg-banking-demo --name app-banking-demo

# Test PostgreSQL connection
psql -h psql-banking-demo.postgres.database.azure.com \
  -U bankingadmin \
  -d bankingdb \
  -c "SELECT NOW();"
```

### Storage upload fails

```bash
# Verify storage connection string
az storage account show-connection-string --name stbankingdemo --resource-group rg-banking-demo

# Check blob container
az storage container list --connection-string "your_connection_string"
```

## Monitoring and Logging

### Application Insights

> App Service → **Application Insights** → Enable → Create new instance

Monitor:
- Request rates
- Response times
- Failure rates
- Dependencies

### Custom Logging

```bash
# View real-time logs
az webapp log tail --resource-group rg-banking-demo --name app-banking-demo

# Download historical logs
az webapp log download --resource-group rg-banking-demo --name app-banking-demo
```

## Scaling

### Scale Up (More Powerful Machine)

> App Service Plan (asp-banking-demo) → **Scale up** → Choose larger tier

Recommended progression:
- Development: B1 (Shared)
- Testing: B2 (Standard)
- Production: P1V2 (Premium)

### Scale Out (More Instances)

> App Service Plan (asp-banking-demo) → **Scale out** → Set instance count

```bash
# via CLI
az appservice plan update \
  --resource-group rg-banking-demo \
  --name asp-banking-demo \
  --number-of-workers 3
```

## Backup and Recovery

### Automated Backups

> App Service → **Backups** → **Configure** → Set retention policy

### Manual Backup

```bash
az webapp config backup create \
  --resource-group rg-banking-demo \
  --name app-banking-demo
```

## Security Best Practices

### 1. Enable HTTPS Only

> App Service → **TLS/SSL settings** → Enable "HTTPS Only"

```bash
az webapp update --resource-group rg-banking-demo --name app-banking-demo --https-only true
```

### 2. Add SSL Certificate

```bash
# Use Azure-managed certificate (free)
az webapp config ssl bind \
  --resource-group rg-banking-demo \
  --name app-banking-demo \
  --certificate-thumbprint <thumbprint>
```

### 3. Configure Managed Identity

> App Service → **Identity** → Enable **System assigned**

### 4. Firewall Rules

```bash
# Add firewall rule to PostgreSQL
az postgres flexible-server firewall-rule create \
  --resource-group rg-banking-demo \
  --name psql-banking-demo \
  --rule-name AllowAppService \
  --start-ip-address <app-service-ip> \
  --end-ip-address <app-service-ip>
```

## Rollback Deployment

```bash
# List recent deployments
az webapp deployment list --resource-group rg-banking-demo --name app-banking-demo

# Redeploy specific version
az webapp deployment slot swap --resource-group rg-banking-demo --name app-banking-demo --slot staging
```

## Cost Optimization

### Monitor Costs

> Cost Analysis → Filter by resource group `rg-banking-demo`

### Reduce Costs

1. Use **B1 Basic** tier instead of Standard (saves ~50%)
2. Enable **Auto-scale** to avoid over-provisioning
3. Use **PostgreSQL Flexible Server** (cheaper than managed)
4. Enable **Reserved Instances** (saves ~30-40%)

## Cleanup

To delete all resources:

```bash
# Delete entire resource group (deletes everything)
az group delete --resource-group rg-banking-demo --yes
```

> ⚠️ This is irreversible! Ensure you have backups if needed.

## Support

For deployment issues:
1. Check Azure App Service logs
2. Review GitHub Actions workflow
3. Verify all environment variables are set
4. Ensure PostgreSQL firewall allows App Service IP
5. Check Service Bus connection string format

---

**Last Updated:** 2024
**Framework:** Node.js 20 LTS + React 18 + Express
**Cloud Platform:** Microsoft Azure

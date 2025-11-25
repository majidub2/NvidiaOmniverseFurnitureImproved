# Complete Google Cloud Platform Setup & Deployment Guide

## Table of Contents
1. [Initial Project Setup](#initial-project-setup)
2. [Service Account Setup (No Keys!)](#service-account-setup)
3. [Enable Required APIs](#enable-required-apis)
4. [Get Gemini API Key](#get-gemini-api-key)
5. [Deploy Backend to Cloud Run](#deploy-backend-to-cloud-run)
6. [Deploy Frontend to Firebase](#deploy-frontend-to-firebase)
7. [Set Up Cloud SQL (Optional)](#set-up-cloud-sql)
8. [Monitoring & Costs](#monitoring-and-costs)

---

## Initial Project Setup

### Create Your GCP Project (Console)

1. Go to https://console.cloud.google.com
2. Click the project dropdown → **"NEW PROJECT"**
3. Fill in:
   - **Project name**: `ai-visual-merchandiser`
   - **Project ID**: Copy this! (e.g., `ai-visual-merchandiser-123456`)
4. Click **"CREATE"**
5. Select your new project

### Enable Billing

⚠️ **Required even for free tier**

1. Go to https://console.cloud.google.com/billing
2. Click **"LINK A BILLING ACCOUNT"**
3. Enter credit card details
4. Click **"SET ACCOUNT"**

---

## Service Account Setup



### Create Service Account (Console)

1. Go to https://console.cloud.google.com/iam-admin/serviceaccounts
2. Click **"+ CREATE SERVICE ACCOUNT"**

**Step 1: Service account details**
- **Name**: `ai-visual-merchandiser-backend`
- **ID**: (auto-fills)
- **Description**: `Service account for backend API`
- Click **"CREATE AND CONTINUE"**

**Step 2: Grant roles**
Add these roles by clicking "Select a role":
- ✅ **Cloud Run Invoker** (roles/run.invoker)
- ✅ **Cloud SQL Client** (roles/cloudsql.client) - if using database
- ✅ **Secret Manager Secret Accessor** (roles/secretmanager.secretAccessor)
- ✅ **Vertex AI User** (roles/aiplatform.user) - for Gemini API

Click **"CONTINUE"** → **"DONE"**

**Important:** Note the service account email:
```
ai-visual-merchandiser-backend@your-project-id.iam.gserviceaccount.com
```

### No Key Download Needed! 🎉

When deploying to Cloud Run, we'll use **Workload Identity** which automatically authenticates your service without keys.

---

## Enable Required APIs

### Via Console (Recommended)

Go to https://console.cloud.google.com/apis/library and enable:

1. **Cloud Run API**
   - Search: "Cloud Run API"
   - Click → **"ENABLE"**

2. **Cloud Build API**
   - Search: "Cloud Build API"
   - Click → **"ENABLE"**

3. **Artifact Registry API**
   - Search: "Artifact Registry API"
   - Click → **"ENABLE"**

4. **Secret Manager API**
   - Search: "Secret Manager API"
   - Click → **"ENABLE"**

5. **Vertex AI API**
   - Search: "Vertex AI API"
   - Click → **"ENABLE"**

6. **Cloud SQL Admin API** (optional, for database)
   - Search: "Cloud SQL Admin API"
   - Click → **"ENABLE"**

### Verify APIs Enabled

1. Go to https://console.cloud.google.com/apis/dashboard
2. You should see all 5-6 APIs listed as "Enabled"

---

## Get Gemini API Key

### Create API Key

1. Go to https://aistudio.google.com/app/apikey
2. Click **"Create API Key"**
3. Select your project: `ai-visual-merchandiser`
4. Click **"Create API key in existing project"**
5. **COPY THE KEY** (starts with `AIzaSy...`)

### Store in Secret Manager (Secure!)

1. Go to https://console.cloud.google.com/security/secret-manager
2. Click **"+ CREATE SECRET"**
3. Fill in:
   - **Name**: `gemini-api-key`
   - **Secret value**: Paste your API key
4. Click **"CREATE SECRET"**

### Grant Service Account Access to Secret

1. Still in Secret Manager, click on `gemini-api-key`
2. Click **"PERMISSIONS"** tab
3. Click **"GRANT ACCESS"**
4. Fill in:
   - **New principals**: `ai-visual-merchandiser-backend@your-project-id.iam.gserviceaccount.com`
   - **Role**: Secret Manager Secret Accessor
5. Click **"SAVE"**

---

## Deploy Backend to Cloud Run

### Prepare Your Code

1. **Update backend/.env** (for local testing only):
```bash
GCP_PROJECT_ID=your-project-id-here
GEMINI_MODEL=gemini-2.0-flash-exp
OMNIVERSE_ENABLED=false
PORT=8080
```

2. **Verify Dockerfile exists** in `backend/` folder

### Deploy via Console (Easiest)

#### Option 1: Direct Upload

1. **Zip your backend folder**:
```bash
cd backend
zip -r backend.zip . -x "*.pyc" "*__pycache__*" ".env"
```

2. Go to https://console.cloud.google.com/run
3. Click **"CREATE SERVICE"**
4. Choose **"Deploy one revision from a source"**
5. Click **"UPLOAD"** and select your `backend.zip`
6. Click **"NEXT"**

#### Option 2: From GitHub (Recommended)

1. Go to https://console.cloud.google.com/run
2. Click **"CREATE SERVICE"**
3. Choose **"Continuously deploy from a repository"**
4. Click **"SET UP WITH CLOUD BUILD"**
5. Connect your GitHub repository
6. Configure:
   - **Repository**: Select your repo
   - **Branch**: `main`
   - **Build type**: Dockerfile
   - **Source location**: `/backend/Dockerfile`
7. Click **"SAVE"**

### Configure the Service

**Service settings:**
- **Service name**: `ai-visual-merchandiser-backend`
- **Region**: `us-central1` (or closest to you)
- **Authentication**: ✅ Allow unauthenticated invocations
  - *This allows your frontend to call the API*
  - *For production, consider Cloud Armor for security*

**Container settings:**
Click **"CONTAINER, VARIABLES & SECRETS, CONNECTIONS, SECURITY"**

**Secrets:**
- Click **"REFERENCE A SECRET"**
- Secret: `gemini-api-key`
- Reference method: **"Exposed as environment variable"**
- Environment variable name: `GEMINI_API_KEY`

**Environment variables:**
Add these manually:
```
GCP_PROJECT_ID = your-project-id
OMNIVERSE_ENABLED = false
PORT = 8080
```

**Service account:**
- Select: `ai-visual-merchandiser-backend@your-project-id.iam.gserviceaccount.com`

**Resources:**
- CPU: 1
- Memory: 512 MiB
- Request timeout: 300 seconds

Click **"CREATE"**

### Wait for Deployment (3-5 minutes)

You'll see:
- ✅ Building container image
- ✅ Deploying to Cloud Run
- ✅ Service URL ready

### Get Your Backend URL

After deployment completes:
1. You'll see your service URL: `https://ai-visual-merchandiser-backend-xxxxx-uc.a.run.app`
2. **COPY THIS URL** - you need it for frontend!

### Test Your Backend

```bash
# Test health endpoint
curl https://ai-visual-merchandiser-backend-xxxxx-uc.a.run.app/api/health

# Should return:
{"status":"healthy","timestamp":"2024-11-25T..."}
```

---

## Deploy Frontend to Firebase

### Install Firebase CLI

```bash
# Install globally
npm install -g firebase-tools

# Login
firebase login
```

### Initialize Firebase

```bash
cd frontend

# Initialize Firebase Hosting
firebase init hosting
```

**Select:**
- ✅ Use an existing project → Select your GCP project
- **Public directory**: `build`
- **Single-page app**: Yes
- **GitHub workflow**: No

### Update Frontend Configuration

Edit `frontend/.env`:
```
REACT_APP_API_BASE=https://your-backend-url.a.run.app/api
```

Replace with YOUR actual Cloud Run backend URL!

### Build & Deploy

```bash
# Build production bundle
npm run build

# Deploy to Firebase
firebase deploy --only hosting
```

**Output:**
```
✔ Deploy complete!

Hosting URL: https://your-project-id.web.app
```

### Your App is Live! 🚀

Visit: `https://your-project-id.web.app`

---

## Set Up Cloud SQL (Optional - Production Database)

### Create Cloud SQL Instance

1. Go to https://console.cloud.google.com/sql
2. Click **"CREATE INSTANCE"**
3. Choose **"PostgreSQL"**

**Configure:**
- **Instance ID**: `ai-visual-merchandiser-db`
- **Password**: Create a strong password (save it!)
- **Database version**: PostgreSQL 15
- **Region**: `us-central1` (same as Cloud Run)
- **Zonal availability**: Single zone (for dev/demo)
- **Machine type**: Shared core (1 vCPU, 0.614 GB) - cheapest option

**Connections:**
- Enable **"Private IP"** (more secure)
- OR Enable **"Public IP"** and add authorized network

Click **"CREATE INSTANCE"** (takes 5-10 minutes)

### Create Database

1. Once instance is ready, click on it
2. Go to **"DATABASES"** tab
3. Click **"CREATE DATABASE"**
4. **Database name**: `furniture_store`
5. Click **"CREATE"**

### Connect Cloud Run to Cloud SQL

1. Go back to your Cloud Run service
2. Click **"EDIT & DEPLOY NEW REVISION"**
3. Scroll to **"CONNECTIONS"**
4. Click **"ADD CONNECTION"**
5. Select your Cloud SQL instance
6. Click **"DEPLOY"**

### Add Database Credentials

**Store password in Secret Manager:**
1. Create secret `db-password` with your database password
2. Grant service account access

**Update Cloud Run environment variables:**
```
USE_CLOUD_SQL=true
CLOUD_SQL_CONNECTION_NAME=your-project:us-central1:ai-visual-merchandiser-db
CLOUD_SQL_DATABASE=furniture_store
CLOUD_SQL_USER=postgres
```

**Add secret reference:**
- Secret: `db-password`
- Environment variable: `CLOUD_SQL_PASSWORD`

---

## Monitoring and Costs

### Set Up Budget Alerts

1. Go to https://console.cloud.google.com/billing/budgets
2. Click **"CREATE BUDGET"**
3. Configure:
   - **Name**: Monthly Budget
   - **Projects**: Select your project
   - **Budget type**: Specified amount
   - **Target amount**: `$50` (adjust as needed)
4. Set alert thresholds:
   - 50% ($25)
   - 90% ($45)
   - 100% ($50)
5. Add email recipients
6. Click **"FINISH"**

### Expected Costs (Estimates)

**Free Tier:**
- Cloud Run: 2 million requests/month FREE
- Firebase Hosting: 10GB storage + 360MB/day transfer FREE
- Secret Manager: 6 active secrets FREE

**Typical Monthly Costs (Low Traffic):**
- Cloud Run: $0 (within free tier)
- Firebase: $0 (within free tier)
- Cloud SQL (if used): ~$10-15/month (smallest instance)
- Gemini API: Pay per use (check current pricing)

**Total Expected:** $0-15/month for development

### View Current Costs

1. Go to https://console.cloud.google.com/billing
2. Click **"Reports"**
3. View breakdown by service

### Monitor Cloud Run

1. Go to https://console.cloud.google.com/run
2. Click your service
3. View:
   - **METRICS**: Request count, latency, error rate
   - **LOGS**: Application logs and errors
   - **REVISIONS**: Deployment history

---

## Troubleshooting

### "Permission Denied" Error

**Solution:**
1. Check service account has required roles
2. Go to IAM: https://console.cloud.google.com/iam-admin/iam
3. Find your service account
4. Click ✏️ (edit)
5. Verify roles listed above

### "Secret not found" Error

**Solution:**
1. Go to Secret Manager: https://console.cloud.google.com/security/secret-manager
2. Verify `gemini-api-key` exists
3. Check Permissions tab
4. Ensure service account has "Secret Manager Secret Accessor" role

### Cloud Run Build Fails

**Solution:**
1. Check Cloud Build logs: https://console.cloud.google.com/cloud-build/builds
2. Common issues:
   - Missing `requirements.txt`
   - Wrong Dockerfile path
   - Dependency conflicts
3. Fix and redeploy

### Frontend Can't Connect to Backend

**Solution:**
1. Check `frontend/.env` has correct backend URL
2. Verify Cloud Run service allows unauthenticated requests
3. Check CORS settings in backend `app.py`

### Database Connection Issues

**Solution:**
1. Verify Cloud SQL connection is added to Cloud Run
2. Check connection name format: `project:region:instance`
3. Ensure service account has "Cloud SQL Client" role
4. Check database name, user, and password are correct

---

## Command Line Alternative (Advanced)

If you prefer CLI instead of Console:

### Install gcloud CLI

```bash
# Install from: https://cloud.google.com/sdk/docs/install

# Login
gcloud auth login

# Set project
gcloud config set project YOUR_PROJECT_ID
```

### Deploy Backend via CLI

```bash
cd backend

# Deploy to Cloud Run
gcloud run deploy ai-visual-merchandiser-backend \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --service-account ai-visual-merchandiser-backend@YOUR_PROJECT_ID.iam.gserviceaccount.com \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest \
  --set-env-vars GCP_PROJECT_ID=YOUR_PROJECT_ID,OMNIVERSE_ENABLED=false
```

---

## Security Best Practices

### Production Checklist

- [ ] Use Secret Manager for all sensitive data (no .env in production)
- [ ] Enable Cloud Armor for DDoS protection
- [ ] Set up VPC Service Controls
- [ ] Use Private IP for Cloud SQL
- [ ] Enable Cloud Run authentication for production
- [ ] Set up proper IAM roles (least privilege)
- [ ] Enable audit logging
- [ ] Set up monitoring alerts
- [ ] Use Cloud CDN for frontend
- [ ] Enable HTTPS only (automatic with Cloud Run)

### Rotate Secrets Regularly

1. Go to Secret Manager
2. Create new version of secret
3. Update Cloud Run to use new version
4. Delete old version after testing

---

## Summary - What We Did

✅ **Created GCP Project** - Your workspace in the cloud  
✅ **Set Up Service Account** - Identity for your app (no keys!)  
✅ **Enabled APIs** - Activated required services  
✅ **Stored Gemini Key Securely** - In Secret Manager  
✅ **Deployed Backend** - Live on Cloud Run with auto-scaling  
✅ **Deployed Frontend** - Live on Firebase Hosting with CDN  
✅ **Set Up Database** - Optional Cloud SQL for persistence  
✅ **Configured Monitoring** - Budget alerts and metrics  

**Your app is now:**
- 🌐 Live on the internet
- 🔒 Secure (no keys exposed)
- 📈 Auto-scaling
- 💰 Cost-efficient
- 📊 Monitored

---

## Next Steps

1. **Test your deployed app** - Visit your Firebase URL
2. **Check metrics** - Monitor Cloud Run performance
3. **Set up custom domain** (optional) - Firebase Hosting supports this
4. **Add CI/CD** - Automate deployments with Cloud Build triggers
5. **Scale up** - Increase resources as needed

---

## Quick Reference

**Important URLs:**
- Console Home: https://console.cloud.google.com
- Cloud Run: https://console.cloud.google.com/run
- Secret Manager: https://console.cloud.google.com/security/secret-manager
- IAM: https://console.cloud.google.com/iam-admin/iam
- Billing: https://console.cloud.google.com/billing
- Gemini API: https://aistudio.google.com/app/apikey

**Your Resources:**
- Backend URL: `https://ai-visual-merchandiser-backend-xxxxx-uc.a.run.app`
- Frontend URL: `https://your-project-id.web.app`
- Service Account: `ai-visual-merchandiser-backend@your-project-id.iam.gserviceaccount.com`

---

**Need Help?**
- GCP Documentation: https://cloud.google.com/docs
- Cloud Run Docs: https://cloud.google.com/run/docs
- Firebase Docs: https://firebase.google.com/docs

Good luck with your deployment! 🚀
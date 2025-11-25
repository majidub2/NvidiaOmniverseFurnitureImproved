# SETUP INSTRUCTIONS

## Prerequisites
- Python 3.8 or higher
- Node.js 14 or higher
- npm (comes with Node.js)
- Gemini API key from Google

## Step-by-Step Setup

### 1. Get Gemini API Key
Visit https://makersuite.google.com/app/apikey and create an API key

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your Gemini API key
python app.py
```

### 3. Frontend Setup (Open new terminal)
```bash
cd frontend
npm install
npm start
```

### 4. Access Application
Open browser to: http://localhost:3000

## Verification
- Backend should show: Running on http://0.0.0.0:5000
- Frontend should automatically open browser
- Dashboard should display with sample data

## Common Issues

**Port 5000 already in use:**
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

**Port 3000 already in use:**
```bash
# Use different port
PORT=3001 npm start
```

**Gemini API errors:**
- Verify API key is correct
- Check API quota hasn't been exceeded
- Ensure API is enabled in Google Cloud Console

## Quick Test
1. Go to Dashboard - should see metrics
2. Go to Analytics - click "Generate AI Insights"
3. Go to Team - view team members
4. Go to 3D Scene - enter a command

## Integration with Omniverse
Connect your separate Omniverse component to:
- POST http://localhost:5000/api/omniverse/scene
- POST http://localhost:5000/api/nlp/process

The Scene Control tab will send commands to these endpoints.

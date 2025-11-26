# AI Visual Merchandiser
Furniture Store Intelligence System powered by NVIDIA Omniverse & Google Gemini AI

Built for Infosys Demo

---

## Features

### 1. Dashboard
- Real-time KPI metrics (Sales, Units, Transactions, Avg Value)
- Smart alerts (Slow movers, Low stock, Zone performance)
- Top 5 performers ranking
- Recent activity timeline

### 2. Analytics
- Comprehensive stock analysis with filtering
- AI-generated insights and recommendations
- Multiple analysis types: Top Movers, Slow Movers, Out-of-Stock Risks, Overstock Risks
- SKU-specific KPIs: Sales Velocity, Weeks of Cover, Sell-Through %, Trend, Efficiency Score
- Weekly performance charts with price/stock overlays
- Category performance comparison
- Sales trends visualization

### 3. Team Management
- Team member performance tracking
- Task assignment system
- AI-generated action plans with step-by-step instructions
- Downloadable action plans
- Progress tracking (Pending, In Progress, Completed)

### 4. 3D Scene Control
- Natural language commands for Omniverse
- Quick command templates
- Real-time scene updates
- Command history tracking
- Integration with NVIDIA Omniverse

---

## Tech Stack

**Backend:**
- Python 3.8+
- Flask
- Google Gemini AI API
- Flask-CORS

**Frontend:**
- React 18
- Recharts (data visualization)
- Axios (HTTP client)

---

## Setup Instructions

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install Python dependencies:
```bash
pip install -r requirements.txt
```

3. Create `.env` file and add your Gemini API key:
```bash
cp .env.example .env
# Edit .env and add: GEMINI_API_KEY=your_actual_api_key
```

4. Run the Flask server:
```bash
python app.py
```

Backend runs on: `http://localhost:5000`

---

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install npm dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

Frontend runs on: `http://localhost:3000`

---

## Quick Start

1. Get Gemini API key from: https://makersuite.google.com/app/apikey
2. Run backend: `cd backend && pip install -r requirements.txt && python app.py`
3. Run frontend: `cd frontend && npm install && npm start`
4. Open browser to: `http://localhost:3000`

---

## Usage Guide

### Analytics Tab
1. Select analysis type from dropdown
2. Optionally select specific SKU
3. Choose week range filter
4. Click "Generate AI Insights"
5. Review recommendations and click "Try in 3D" or "Create Task"

### Team Management Tab
1. View team member performance
2. Assign tasks to team members from recommendations
3. Generate detailed action plans
4. Download plans for distribution
5. Track task status

### 3D Scene Control Tab
1. Enter natural language commands
2. Use quick command templates
3. Execute commands to update Omniverse scene
4. View command history

---

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/stock/all` - Get all stock data
- `GET /api/stock/<sku>` - Get specific SKU data
- `GET /api/analytics/dashboard` - Dashboard metrics
- `POST /api/analytics/insights` - Generate AI insights
- `GET /api/recommendations` - Get all recommendations
- `POST /api/recommendations/assign` - Assign task to team member
- `POST /api/team/action-plan` - Generate action plan
- `POST /api/omniverse/scene` - Update Omniverse scene
- `POST /api/nlp/process` - Process natural language command

---

## Omniverse Integration

This application is designed to integrate with your NVIDIA Omniverse component. The Scene Control tab sends commands to the Omniverse backend which should handle:

1. Scene loading and initialization
2. Object manipulation based on AI-processed commands
3. Real-time updates to 3D visualization

Connect your Omniverse component to the backend API endpoints for full functionality.

---

## Demo Data

The application includes 8 weeks of dummy data for 12 furniture items:
- Week 1: Oct 1-7
- Week 2: Oct 8-14
- ...
- Week 8: Nov 19-25

Categories: Seating, Tables, Chairs, Bedroom, Storage, Decor

---

## Notes for Infosys Demo

- AI insights are optimized for simple, achievable 3D scene modifications
- Team collaboration features simulate real merchandising workflows
- All data is in-memory (resets on server restart)
- Omniverse integration requires your separate Omniverse component

---

## Troubleshooting

**Backend won't start:**
- Check Python version (3.8+)
- Verify all packages installed
- Check Gemini API key is valid

**Frontend won't start:**
- Check Node.js version (14+)
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check port 3000 is available

**API errors:**
- Verify backend is running on port 5000
- Check CORS settings
- Verify Gemini API key and quota

---

Built with ❤️ for Infosys NVIDIA Omniverse Demo

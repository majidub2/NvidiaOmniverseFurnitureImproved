from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai
from datetime import datetime, timedelta
import json
import os
from collections import defaultdict
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure Gemini API from environment
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-2.0-flash-exp')
GCP_PROJECT_ID = os.getenv('GCP_PROJECT_ID')
GCP_LOCATION = os.getenv('GCP_LOCATION', 'us-central1')
OMNIVERSE_SERVER_URL = os.getenv('OMNIVERSE_SERVER_URL', 'http://localhost:8080')
OMNIVERSE_SCENE_PATH = os.getenv('OMNIVERSE_SCENE_PATH', 'omniverse://localhost/Projects/FurnitureStore/main_floor.usd')
OMNIVERSE_ENABLED = os.getenv('OMNIVERSE_ENABLED', 'false').lower() == 'true'

if not GEMINI_API_KEY:
    print("\n" + "="*60)
    print("ERROR: GEMINI_API_KEY not found in environment variables!")
    print("="*60)
    print("Please set GEMINI_API_KEY in backend/.env file")
    print("Get your API key from: https://makersuite.google.com/app/apikey")
    print("="*60 + "\n")
    model = None
else:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel(GEMINI_MODEL)
        
        # Test the connection
        print("\n" + "="*60)
        print("Testing Gemini AI connection...")
        test_response = model.generate_content("Hello")
        print("SUCCESS: Connected to Gemini AI successfully!")
        print(f"   Model: {GEMINI_MODEL}")
        print(f"   Test response: {test_response.text[:50]}...")
        print("="*60 + "\n")
    except Exception as e:
        print("\n" + "="*60)
        print("ERROR: Failed to connect to Gemini AI")
        print("="*60)
        print(f"Error details: {str(e)}")
        print("\nPossible causes:")
        print("1. Invalid API key")
        print("2. API quota exceeded")
        print("3. Network connection issues")
        print("4. Model name incorrect")
        print("\nCheck your GEMINI_API_KEY in backend/.env")
        print("="*60 + "\n")
        model = None

# In-memory storage
recommendations = []
team_members = {}
task_assignments = {}
stock_data = {}

# Load mock data from JSON file
def load_mock_data():
    """Load furniture items from JSON file"""
    mock_data_path = os.getenv('MOCK_DATA_PATH', './database/mock_data.json')
    
    # Try relative path from backend directory
    if not os.path.exists(mock_data_path):
        mock_data_path = '../database/mock_data.json'
    
    # Try absolute path
    if not os.path.exists(mock_data_path):
        base_dir = os.path.dirname(os.path.abspath(__file__))
        mock_data_path = os.path.join(base_dir, '..', 'database', 'mock_data.json')
    
    try:
        with open(mock_data_path, 'r') as f:
            data = json.load(f)
            return data.get('furniture_items', [])
    except FileNotFoundError:
        print(f"WARNING: Mock data file not found at {mock_data_path}")
        print("Using fallback data...")
        return get_fallback_data()
    except json.JSONDecodeError as e:
        print(f"ERROR: Could not parse JSON from {mock_data_path}: {e}")
        return get_fallback_data()

def get_fallback_data():
    """Fallback data if JSON file can't be loaded"""
    return [
        {
            "product_code": "APL-CHR",
            "name": "Appleseed Armchair",
            "colour": "Cream",
            "category": "Chairs",
            "collection": "Appleseed",
            "cost_price": 35.00,
            "selling_price": 99.99,
            "margin_percentage": 65.00,
            "stock_quantity": 18
        }
    ]

def generate_weekly_sales_data(item):
    """Generate 8 weeks of mock sales data (Oct 1 - Nov 25, 2024)"""
    import random
    
    weekly_data = []
    start_date = datetime(2024, 10, 1)
    
    # Base sales patterns by category
    if item['category'] == 'Chairs':
        base_sales = random.randint(8, 12)
        variance = 3
    elif item['category'] == 'Sofas':
        base_sales = random.randint(3, 6)
        variance = 2
    else:  # Tables
        base_sales = random.randint(5, 8)
        variance = 2
    
    current_stock = item['stock_quantity']
    
    for week_num in range(1, 9):
        week_start = start_date + timedelta(days=(week_num-1)*7)
        week_end = week_start + timedelta(days=6)
        
        # Calculate sales with variation
        sales_variation = base_sales + random.randint(-variance, variance)
        
        # Restock BEFORE selling if stock is low
        if current_stock < 15:
            restock_amount = random.randint(20, 30)
            current_stock += restock_amount
        
        # Can't sell more than we have
        units_sold = min(sales_variation, current_stock)
        current_stock = max(0, current_stock - units_sold)
        
        revenue = units_sold * item['selling_price']
        profit = units_sold * (item['selling_price'] - item['cost_price'])
        
        weekly_data.append({
            "week_number": week_num,
            "week_start": week_start.strftime("%Y-%m-%d"),
            "week_end": week_end.strftime("%Y-%m-%d"),
            "units_sold": units_sold,
            "revenue": round(revenue, 2),
            "profit": round(profit, 2),
            "stock_level": current_stock,
            "price": item['selling_price'],
            "needs_reorder": current_stock < 15,
            "incoming_delivery": {
                "quantity": random.randint(15, 25) if current_stock < 10 else 0,
                "expected_date": (week_end + timedelta(days=random.randint(3, 7))).strftime("%Y-%m-%d"),
                "days_away": random.randint(3, 7)
            } if current_stock < 10 else None
        })
    
    return weekly_data

def initialize_stock_data():
    """Initialize stock data with weekly sales"""
    global stock_data
    
    furniture_items = load_mock_data()
    
    for item in furniture_items:
        product_code = item['product_code']
        stock_data[product_code] = {
            "product_code": product_code,
            "name": item['name'],
            "colour": item['colour'],
            "category": item['category'],
            "collection": item.get('collection', 'Standard'),
            "cost_price": item['cost_price'],
            "selling_price": item['selling_price'],
            "margin_percentage": item.get('margin_percentage', 
                round(((item['selling_price'] - item['cost_price']) / item['selling_price']) * 100, 2)),
            "season": item.get('season', 'All-Season'),
            "arrival_date": item.get('arrival_date', '2024-08-01'),
            "is_new_arrival": item.get('is_new_arrival', False),
            "weekly_data": generate_weekly_sales_data(item)
        }
    
    print(f"Initialized stock data for {len(stock_data)} products")

def initialize_team_members():
    """Initialize team member data"""
    global team_members
    
    team_members = {
        "sarah": {
            "name": "Sarah",
            "role": "Visual Merchandiser",
            "email": "sarah@furniturestore.com",
            "tasks_completed": 0,
            "tasks_total": 0,
            "success_rate": 0
        },
        "mike": {
            "name": "Mike",
            "role": "Store Manager",
            "email": "mike@furniturestore.com",
            "tasks_completed": 0,
            "tasks_total": 0,
            "success_rate": 0
        },
        "alex": {
            "name": "Alex",
            "role": "Display Specialist",
            "email": "alex@furniturestore.com",
            "tasks_completed": 0,
            "tasks_total": 0,
            "success_rate": 0
        }
    }

# Initialize data on startup
initialize_stock_data()
initialize_team_members()

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy", "timestamp": datetime.now().isoformat()})

@app.route('/api/stock/all', methods=['GET'])
def get_all_stock():
    """Get all stock data"""
    return jsonify(stock_data)

@app.route('/api/stock/<product_code>', methods=['GET'])
def get_stock_by_code(product_code):
    """Get stock data for a specific product code"""
    if product_code not in stock_data:
        return jsonify({"error": "Product code not found"}), 404
    return jsonify(stock_data[product_code])

@app.route('/api/analytics/dashboard', methods=['GET'])
def get_dashboard_metrics():
    """Get dashboard metrics and insights"""
    
    # Calculate overall metrics
    total_sales = 0
    total_units = 0
    total_transactions = 0
    total_profit = 0
    
    slow_movers = []
    top_performers = []
    low_stock_items = []
    category_performance = {"Chairs": 0, "Sofas": 0, "Tables": 0}
    
    for product_code, data in stock_data.items():
        for week in data['weekly_data']:
            total_sales += week['revenue']
            total_units += week['units_sold']
            total_transactions += week['units_sold']  # Assuming 1 transaction per unit
            total_profit += week['profit']
        
        # Track category performance
        category = data['category']
        if category in category_performance:
            category_sales = sum([w['revenue'] for w in data['weekly_data']])
            category_performance[category] += category_sales
        
        # Calculate average weekly sales
        avg_weekly_sales = sum([w['units_sold'] for w in data['weekly_data']]) / len(data['weekly_data'])
        current_stock = data['weekly_data'][-1]['stock_level']
        
        # Identify slow movers (<7 units/week average)
        if avg_weekly_sales < 7:
            slow_movers.append({
                "product_code": product_code,
                "name": data['name'],
                "avg_weekly_sales": round(avg_weekly_sales, 1),
                "current_stock": current_stock
            })
        
        # Identify top performers (>10 units/week average)
        if avg_weekly_sales >= 10:
            total_units = sum([w['units_sold'] for w in data['weekly_data']])
            total_revenue = sum([w['revenue'] for w in data['weekly_data']])
            top_performers.append({
                "product_code": product_code,
                "name": data['name'],
                "category": data['category'],
                "colour": data['colour'],
                "avg_weekly_sales": round(avg_weekly_sales, 1),
                "total_units": total_units,
                "total_revenue": total_revenue
            })
        
        # Identify low stock items (<8 units)
        if current_stock < 8:
            low_stock_items.append({
                "product_code": product_code,
                "name": data['name'],
                "current_stock": current_stock,
                "avg_weekly_sales": round(avg_weekly_sales, 1)
            })
    
    # Sort top performers by revenue
    top_performers.sort(key=lambda x: x['total_revenue'], reverse=True)
    
    return jsonify({
        "metrics": {
            "total_sales": round(total_sales, 2),
            "total_units": total_units,
            "total_transactions": total_transactions,
            "total_profit": round(total_profit, 2),
            "avg_transaction_value": round(total_sales / total_transactions, 2) if total_transactions > 0 else 0
        },
        "alerts": {
            "low_stock": low_stock_items,
            "slow_movers": slow_movers
        },
        "top_performers": top_performers[:5],
        "category_performance": category_performance
    })

@app.route('/api/analytics/insights', methods=['POST'])
def generate_analytics_insights():
    """Generate AI insights with paragraph analysis + recommendation"""
    data = request.json
    product_code = data.get('product_code', None)
    time_period = data.get('time_period', 'all')
    
    if not model:
        return jsonify({"error": "AI model not initialized"}), 503
    
    try:
        if not product_code or product_code not in stock_data:
            return jsonify({"error": "Please select a valid product"}), 400
        
        item_data = stock_data[product_code]
        
        # Filter weekly data based on time period
        if time_period == 'q1':
            weekly_data = item_data['weekly_data'][0:4]
            period_label = "Weeks 1-4 (Oct 1 - Oct 28)"
        elif time_period == 'q2':
            weekly_data = item_data['weekly_data'][4:8]
            period_label = "Weeks 5-8 (Oct 29 - Nov 25)"
        elif time_period == 'recent':
            weekly_data = item_data['weekly_data'][5:8]
            period_label = "Recent weeks (6-8)"
        else:
            weekly_data = item_data['weekly_data']
            period_label = "All 8 weeks"
        
        # Calculate stats for selected period
        total_units = sum([w['units_sold'] for w in weekly_data])
        avg_weekly = total_units / len(weekly_data) if len(weekly_data) > 0 else 0
        current_stock = item_data['weekly_data'][-1]['stock_level']
        total_revenue = sum([w['revenue'] for w in weekly_data])
        
        prompt = f"""You are an AI visual merchandising analyst for a furniture store. 

Analyze this product's performance and provide:
1. A detailed paragraph (4-6 sentences) analyzing the data
2. One specific, actionable recommendation for the visual merchandising team

Product: {item_data['name']} ({product_code})
Category: {item_data['category']}
Colour: {item_data['colour']}
Price: £{item_data['selling_price']}
Margin: {item_data['margin_percentage']}%
Collection: {item_data.get('collection', 'N/A')}

TIME PERIOD: {period_label}
Current Stock: {current_stock} units
Total Units Sold in Period: {total_units}
Average Weekly Sales: {avg_weekly:.1f} units/week
Total Revenue in Period: £{total_revenue:.2f}

Weekly Data for Selected Period:
{json.dumps(weekly_data, indent=2)}

INSTRUCTIONS:
1. Write a detailed paragraph analyzing:
   - Sales trends in the selected period (increasing, decreasing, stable?)
   - Stock status (adequate, low, critical?)
   - Performance relative to price point
   - Any notable patterns (e.g., strong start then dropped off)
   - Revenue contribution
   
2. Provide ONE specific merchandising recommendation based on your analysis:
   - If selling well: optimize placement for maximum visibility
   - If slow: suggest promotional display or pairing
   - If low stock: highlight scarcity to drive urgency
   - Consider the collection matching sofa pairing

Format your response as JSON:
{{
  "analysis": "Your detailed paragraph here...",
  "recommendation": {{
    "action": "Specific action to take",
    "reason": "Why this will improve sales based on the data"
  }}
}}

Be specific about the time period in your analysis. Use UK English and £ symbol."""

        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        # Clean markdown if present
        if response_text.startswith('```json'):
            response_text = response_text.replace('```json', '').replace('```', '').strip()
        elif response_text.startswith('```'):
            response_text = response_text.replace('```', '').strip()
        
        try:
            insight_data = json.loads(response_text)
            
            return jsonify({
                "insight": {
                    "product_code": product_code,
                    "product_name": item_data['name'],
                    "time_period": period_label,
                    "analysis": insight_data.get("analysis", ""),
                    "recommendation": {
                        "action": insight_data.get("recommendation", {}).get("action", ""),
                        "reason": insight_data.get("recommendation", {}).get("reason", ""),
                        "product_code": product_code
                    }
                }
            })
        except json.JSONDecodeError:
            # Fallback if JSON parsing fails
            return jsonify({
                "insight": {
                    "product_code": product_code,
                    "product_name": item_data['name'],
                    "time_period": period_label,
                    "analysis": response_text,
                    "recommendation": {
                        "action": "Review product placement",
                        "reason": "Based on current performance data",
                        "product_code": product_code
                    }
                }
            })
            
    except Exception as e:
        print(f"Error generating insights: {str(e)}")
        return jsonify({"error": "Failed to generate insights", "details": str(e)}), 500

@app.route('/api/recommendations', methods=['GET'])
def get_recommendations():
    """Get all recommendations with team assignments"""
    return jsonify({
        "recommendations": recommendations,
        "team_members": team_members
    })

@app.route('/api/recommendations/create', methods=['POST'])
def create_recommendation():
    """Create a new recommendation from AI insights"""
    data = request.json
    
    recommendation = {
        "id": f"rec_{datetime.now().timestamp()}",
        "action": data.get('action', ''),
        "reason": data.get('reason', ''),
        "product_code": data.get('product_code'),
        "assigned_to": None,
        "status": "pending",
        "priority": data.get('priority', 'medium'),
        "created_at": datetime.now().isoformat()
    }
    
    recommendations.append(recommendation)
    return jsonify({"success": True, "recommendation": recommendation})

@app.route('/api/recommendations/assign', methods=['POST'])
def assign_recommendation():
    """Assign a recommendation to a team member"""
    data = request.json
    insight_id = data.get('insight_id')
    team_member = data.get('team_member')
    
    # Find and update the recommendation
    for rec in recommendations:
        if rec.get('id') == insight_id:
            rec['assigned_to'] = team_member
            rec['status'] = 'in_progress'
            rec['assigned_at'] = datetime.now().isoformat()
            
            # Update team member stats
            if team_member in team_members:
                team_members[team_member]['tasks_total'] += 1
            
            # Track assignment
            if team_member not in task_assignments:
                task_assignments[team_member] = []
            task_assignments[team_member].append(rec)
            
            return jsonify({"success": True, "recommendation": rec})
    
    return jsonify({"error": "Recommendation not found"}), 404

@app.route('/api/recommendations/<rec_id>/status', methods=['PUT'])
def update_recommendation_status(rec_id):
    """Update recommendation status"""
    data = request.json
    new_status = data.get('status')
    
    for rec in recommendations:
        if rec['id'] == rec_id:
            rec['status'] = new_status
            rec['updated_at'] = datetime.now().isoformat()
            
            # Update team member completion stats
            if new_status == 'completed' and rec.get('assigned_to'):
                member_id = rec['assigned_to']
                if member_id in team_members:
                    team_members[member_id]['tasks_completed'] += 1
                    total = team_members[member_id]['tasks_total']
                    completed = team_members[member_id]['tasks_completed']
                    team_members[member_id]['success_rate'] = round((completed / total) * 100, 0)
            
            return jsonify({"success": True, "recommendation": rec})
    
    return jsonify({"error": "Recommendation not found"}), 404

@app.route('/api/team/members', methods=['GET'])
def get_team_members():
    """Get all team members"""
    return jsonify({"team_members": team_members})

@app.route('/api/team/<member_id>/tasks', methods=['GET'])
def get_member_tasks(member_id):
    """Get tasks assigned to a specific team member"""
    member_tasks = [rec for rec in recommendations if rec.get('assigned_to') == member_id]
    return jsonify({
        "member_id": member_id,
        "member_name": team_members.get(member_id, {}).get('name', 'Unknown'),
        "tasks": member_tasks
    })

@app.route('/api/team/action-plan', methods=['POST'])
def generate_action_plan():
    """Generate detailed action plan for a recommendation"""
    data = request.json
    recommendation = data.get('recommendation', {})
    
    if not model:
        return jsonify({"error": "AI model not initialized"}), 503
    
    try:
        prompt = f"""Create a detailed action plan for this visual merchandising task:

Task: {recommendation.get('action', '')}
Reason: {recommendation.get('reason', '')}
Product: {recommendation.get('product_code', '')}

Provide a detailed step-by-step action plan with:
1. Clear numbered steps (3-5 steps)
2. Tools/materials needed
3. Safety considerations
4. Estimated time to complete

Format as JSON:
{{
  "steps": ["Step 1...", "Step 2...", ...],
  "tools_needed": ["Tool 1", "Tool 2", ...],
  "safety_notes": ["Safety note 1", ...],
  "estimated_time": "30 minutes"
}}"""

        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        # Clean markdown
        if response_text.startswith('```json'):
            response_text = response_text.replace('```json', '').replace('```', '').strip()
        elif response_text.startswith('```'):
            response_text = response_text.replace('```', '').strip()
        
        action_plan = json.loads(response_text)
        return jsonify({"success": True, "action_plan": action_plan})
        
    except Exception as e:
        print(f"Error generating action plan: {str(e)}")
        return jsonify({"error": "Failed to generate action plan"}), 500

@app.route('/api/nlp/process', methods=['POST'])
def process_natural_language():
    """Process natural language command for Omniverse"""
    data = request.json
    command = data.get('command', '')
    
    if not model:
        return jsonify({"error": "AI model not initialized"}), 503
    
    try:
        prompt = f"""Parse this natural language command for a 3D furniture store scene:

Command: "{command}"

Extract and return as JSON:
{{
  "action": "move|rotate|scale|add|remove",
  "object": "name of furniture item",
  "location": "specific location description",
  "parameters": {{"rotation": 0, "distance": 0, etc}}
}}

Examples:
"Move the leather sofa to the front window" ->
{{"action": "move", "object": "leather sofa", "location": "front window"}}

"Rotate the oak table 90 degrees" ->
{{"action": "rotate", "object": "oak table", "parameters": {{"degrees": 90}}}}

Parse the command above:"""

        response = model.generate_content(prompt)
        response_text = response.text.strip()
        
        # Clean markdown
        if response_text.startswith('```json'):
            response_text = response_text.replace('```json', '').replace('```', '').strip()
        elif response_text.startswith('```'):
            response_text = response_text.replace('```', '').strip()
        
        parsed_command = json.loads(response_text)
        return jsonify({
            "success": True,
            "original_command": command,
            "parsed": parsed_command
        })
        
    except Exception as e:
        print(f"Error parsing command: {str(e)}")
        return jsonify({"error": "Failed to parse command"}), 500

@app.route('/api/omniverse/scene', methods=['POST'])
def execute_omniverse_command():
    """Execute command in Omniverse scene (placeholder)"""
    data = request.json
    command = data.get('command', '')
    
    if not OMNIVERSE_ENABLED:
        return jsonify({
            "success": True,
            "message": f"Omniverse integration disabled. Command received: {command}",
            "omniverse_enabled": False
        })
    
    # Placeholder for actual Omniverse integration
    # In real implementation, this would call Omniverse API
    return jsonify({
        "success": True,
        "message": f"Command executed in Omniverse: {command}",
        "scene_updated": True
    })

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug)

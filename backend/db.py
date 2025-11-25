"""
Database Abstraction Layer
===========================

This module provides a clean interface for data operations.
Currently uses in-memory storage, but can be easily swapped to:
- PostgreSQL (Google Cloud SQL)
- Firebase Firestore
- MongoDB

TO SWITCH TO GOOGLE CLOUD SQL (PostgreSQL):
===========================================
1. Uncomment PostgreSQL code below
2. Set USE_CLOUD_SQL=true in .env
3. Update connection details in .env:
   - DB_USER
   - DB_PASSWORD
   - DB_NAME
   - DB_HOST (Cloud SQL connection name)

4. Install psycopg2:
   pip install psycopg2-binary

5. Run migrations (create tables):
   python migrate_db.py
"""

import os
import json
from datetime import datetime

# Toggle between in-memory and database
USE_CLOUD_SQL = os.getenv('USE_CLOUD_SQL', 'false').lower() == 'true'

# ============================================
# OPTION 1: IN-MEMORY STORAGE (CURRENT)
# ============================================
if not USE_CLOUD_SQL:
    print("📦 Using IN-MEMORY storage (data resets on restart)")
    
    # In-memory data structures
    _recommendations = []
    _team_members = {}
    _task_assignments = {}
    _stock_data = {}
    
    class DataStore:
        """In-memory data store"""
        
        @staticmethod
        def get_all_recommendations():
            return _recommendations
        
        @staticmethod
        def add_recommendation(rec):
            _recommendations.append(rec)
            return rec
        
        @staticmethod
        def update_recommendation(rec_id, updates):
            for rec in _recommendations:
                if rec.get('id') == rec_id:
                    rec.update(updates)
                    return rec
            return None
        
        @staticmethod
        def get_stock_data():
            return _stock_data
        
        @staticmethod
        def set_stock_data(data):
            global _stock_data
            _stock_data = data
        
        @staticmethod
        def get_team_members():
            return _team_members
        
        @staticmethod
        def set_team_members(members):
            global _team_members
            _team_members = members

# ============================================
# OPTION 2: GOOGLE CLOUD SQL (PostgreSQL)
# ============================================
else:
    print("🗄️  Using GOOGLE CLOUD SQL (PostgreSQL)")
    
    # Uncomment when ready to use Cloud SQL:
    """
    import psycopg2
    from psycopg2.extras import RealDictCursor
    
    # Cloud SQL connection
    def get_db_connection():
        return psycopg2.connect(
            dbname=os.getenv('DB_NAME'),
            user=os.getenv('DB_USER'),
            password=os.getenv('DB_PASSWORD'),
            host=os.getenv('DB_HOST'),
            port=os.getenv('DB_PORT', 5432)
        )
    
    class DataStore:
        
        @staticmethod
        def get_all_recommendations():
            conn = get_db_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            cursor.execute('SELECT * FROM recommendations')
            results = cursor.fetchall()
            conn.close()
            return [dict(row) for row in results]
        
        @staticmethod
        def add_recommendation(rec):
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute(
                '''INSERT INTO recommendations (id, action, reason, product_code, status, created_at)
                   VALUES (%s, %s, %s, %s, %s, %s)''',
                (rec['id'], rec['action'], rec['reason'], rec.get('product_code'), 
                 rec.get('status', 'pending'), rec.get('created_at'))
            )
            conn.commit()
            conn.close()
            return rec
        
        @staticmethod
        def update_recommendation(rec_id, updates):
            conn = get_db_connection()
            cursor = conn.cursor()
            
            # Build dynamic UPDATE query
            set_clause = ', '.join([f"{k} = %s" for k in updates.keys()])
            values = list(updates.values()) + [rec_id]
            
            cursor.execute(
                f'UPDATE recommendations SET {set_clause} WHERE id = %s',
                values
            )
            conn.commit()
            conn.close()
            return updates
        
        @staticmethod
        def get_stock_data():
            conn = get_db_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            cursor.execute('SELECT * FROM stock_data')
            results = cursor.fetchall()
            conn.close()
            return {row['product_code']: dict(row) for row in results}
        
        # Add more methods as needed...
    """
    
    # Fallback to in-memory if Cloud SQL not configured
    print("⚠️  WARNING: Cloud SQL enabled but not configured!")
    print("Falling back to in-memory storage")
    USE_CLOUD_SQL = False
    from backend.db import DataStore  # This will use in-memory version

# Export the data store
db = DataStore()

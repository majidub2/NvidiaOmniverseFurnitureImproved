// Type definitions for AI Visual Merchandiser

export interface WeeklyData {
  week_number: number;
  week_start: string;
  week_end: string;
  units_sold: number;
  revenue: number;
  profit: number;
  stock_level: number;
  price: number;
  needs_reorder: boolean;
  incoming_delivery?: {
    quantity: number;
    expected_date: string;
    days_away: number;
  } | null;
}

export interface ProductData {
  product_code: string;
  name: string;
  colour: string;
  category: string;
  collection: string;
  cost_price: number;
  selling_price: number;
  margin_percentage: number;
  season: string;
  arrival_date: string;
  is_new_arrival: boolean;
  weekly_data: WeeklyData[];
}

export interface StockData {
  [product_code: string]: ProductData;
}

export interface Metrics {
  total_sales: number;
  total_units: number;
  total_transactions: number;
  total_profit: number;
  avg_transaction_value: number;
}

export interface LowStockItem {
  product_code: string;
  name: string;
  current_stock: number;
  avg_weekly_sales: number;
}

export interface SlowMover {
  product_code: string;
  name: string;
  avg_weekly_sales: number;
  current_stock: number;
}

export interface TopPerformer {
  product_code: string;
  name: string;
  category: string;
  colour: string;
  avg_weekly_sales: number;
  total_units: number;
  total_revenue: number;
}

export interface Alerts {
  low_stock: LowStockItem[];
  slow_movers: SlowMover[];
}

export interface CategoryPerformance {
  Chairs: number;
  Sofas: number;
  Tables: number;
}

export interface DashboardData {
  metrics: Metrics;
  alerts: Alerts;
  top_performers: TopPerformer[];
  category_performance: CategoryPerformance;
}

export interface Recommendation {
  action: string;
  reason: string;
  product_code: string;
}

export interface Insight {
  product_code: string;
  product_name: string;
  time_period: string;
  analysis: string;
  recommendation: Recommendation;
}

export interface RecommendationItem {
  id: string;
  action: string;
  reason: string;
  product_code: string | null;
  assigned_to: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  assigned_at?: string;
  updated_at?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  tasks_completed: number;
  tasks_total: number;
  success_rate: number;
}

export interface ActionPlan {
  steps: string[];
  tools_needed: string[];
  safety_notes: string[];
  estimated_time: string;
}

export interface SceneUpdate {
  success: boolean;
  message: string;
  command?: string;
  collection?: string;
}

export interface ChartDataPoint {
  week_start: string;
  units_sold: number;
  stock_level: number;
}

export interface CategoryChartData {
  category: string;
  sales: number;
}

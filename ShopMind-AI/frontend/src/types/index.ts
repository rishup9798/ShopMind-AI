export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'customer' | 'admin';
  is_active: boolean;
  phone?: string;
  avatar_url?: string;
  address?: Address | Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  is_active?: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text?: string;
  is_primary: boolean;
  sort_order: number;
}

export interface InventoryInfo {
  quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  is_low_stock: boolean;
  reorder_point: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  short_description?: string;
  sku: string;
  price: number;
  original_price?: number;
  cost_price?: number;
  brand?: string;
  category_id?: string;
  category?: Category;
  images?: ProductImage[];
  inventory?: InventoryInfo;
  is_active: boolean;
  is_featured: boolean;
  tags?: string[];
  specifications?: Record<string, string>;
  meta_title?: string;
  meta_description?: string;
  seo_keywords?: string;
  rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  product_name: string;
  product_sku: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'payment_failed';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled';
  payment?: Payment;
  customer_name?: string;
  customer_email?: string;
  payment_method: string;
  items: OrderItem[];
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  total: number;
  shipping_address?: Address | Record<string, any>;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Address {
  full_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
}

export interface CartItem {
  product_id: string;
  product: Product;
  quantity: number;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  title?: string;
  body?: string;
  reviewer_name?: string;
  product_name?: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  sentiment_score?: number;
  created_at: string;
}

export interface Competitor {
  id: string;
  name: string;
  website_url?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
}

export interface CompetitorProduct {
  id: string;
  competitor_id: string;
  our_product_id?: string;
  name: string;
  url?: string;
  price?: number;
  features?: Record<string, any>;
  data_source?: string;
  competitor_name?: string;
  our_product_name?: string;
  our_price?: number;
  last_updated?: string;
}

export interface PricingRecommendation {
  id: string;
  product_id: string;
  current_price: number;
  recommended_price: number;
  minimum_safe_price: number;
  estimated_margin?: number;
  competitor_price_min?: number;
  competitor_price_max?: number;
  reasoning?: string;
  confidence?: number;
  status: 'pending' | 'approved' | 'rejected' | 'changes_requested' | 'superseded';
  product_name?: string;
  approval_request_id?: string;
  generated_by: string;
  created_at: string;
}

export interface MarketingCampaign {
  id: string;
  name: string;
  objective?: string;
  target_audience?: Record<string, any>;
  product_id?: string;
  campaign_copy?: string;
  social_caption?: string;
  email_subject?: string;
  email_body?: string;
  suggested_channels?: string[];
  success_metrics?: Record<string, any>;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'scheduled' | 'published' | 'archived';
  generation_mode?: string;
  approval_request_id?: string;
  created_at: string;
}

export interface AgentExecution {
  id: string;
  agent_name: string;
  task_type: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  input_data?: Record<string, any>;
  started_at?: string;
  completed_at?: string;
  error_message?: string;
  execution_mode: AgentMode;
  model_name?: string;
  created_at: string;
}

export interface AgentResult {
  id: string;
  execution_id: string;
  result_type: string;
  result_data?: Record<string, any>;
  related_product_id?: string;
  created_at: string;
}

export interface ApprovalRequest {
  id: string;
  request_type: 'price_change' | 'campaign_publish' | 'reorder' | 'content_update';
  status: 'pending' | 'approved' | 'rejected' | 'changes_requested' | 'superseded';
  title: string;
  description?: string;
  proposed_data?: Record<string, any>;
  previous_data?: Record<string, any>;
  related_entity_id?: string;
  related_entity_type?: string;
  submitted_by?: string;
  reviewed_by?: string;
  reviewer_notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  related_entity_id?: string;
  related_entity_type?: string;
  created_at: string;
}

export interface AnalyticsOverview {
  total_revenue: number;
  total_orders: number;
  avg_order_value: number;
  total_customers: number;
  revenue_trend: { date: string; revenue: number }[];
  order_trend: { date: string; count: number }[];
  top_products: { name: string; revenue: number; units_sold: number }[];
  category_performance: { name: string; revenue: number; percentage: number }[];
  recent_orders: { order_number: string; customer_name?: string; total: number; status: string; created_at: string }[];
  inventory_alerts: { product_name: string; available_quantity: number; reorder_point: number }[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  skip: number;
  limit: number;
}

export type PaymentOutcome = 'success' | 'failure';

export interface Payment {
  status: string;
  method?: string;
  amount: number;
  currency: string;
  transaction_id?: string;
  gateway_response?: string;
}

export interface ShippingAddress {
  full_name: string;
  email?: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
}

export interface ProductInput {
  name: string;
  sku: string;
  price: number;
  original_price?: number | null;
  cost_price?: number | null;
  brand?: string;
  category_id?: string;
  description?: string;
  short_description?: string;
  is_featured?: boolean;
  initial_quantity?: number;
  image_url?: string;
}

export interface Wishlist {
  items: { id: string; product_id: string; added_at: string; product?: Product }[];
}

export interface AppMeta {
  ai_mode: 'demo' | 'llm';
  llm_model?: string | null;
  payments: string;
  demo_logins: boolean;
  database_driver: string;
  tax_rate: number;
  free_shipping_over: number;
  shipping_fee: number;
}

export interface InventoryRow {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  incoming_quantity: number;
  reorder_point: number;
  reorder_quantity: number;
  is_low_stock: boolean;
  last_restocked_at?: string;
}

export type AgentMode = 'demo' | 'llm' | 'rules';

export interface AgentRunResponse {
  execution_id: string;
  status: string;
  mode: AgentMode;
  model?: string | null;
  // Shape depends on the agent; see components/admin/AgentResultView
  data: Record<string, any>;
  message?: string;
  approval_request_id?: string | null;
  approval_request_ids?: string[];
  campaign_id?: string;
}

export interface StoredAgentResult {
  execution_id: string;
  mode: AgentMode;
  model?: string | null;
  product_id?: string | null;
  data: Record<string, any>;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  entity_type?: string;
  entity_id?: string;
  user_email?: string;
  old_value?: Record<string, unknown>;
  new_value?: Record<string, unknown>;
  created_at: string;
}

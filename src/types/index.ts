export type PriceMode = 'show_price' | 'stock_only' | 'call_for_estimate';

export type UserRoleType = 'owner' | 'staff';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  short_code: string;
  logo_url?: string;
  is_primary: boolean;
  sort_order: number;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  part_number: string;
  brand_id: string | null;
  category_id: string | null;
  description: string;
  image_url: string;
  image_path?: string;
  price: number | null;
  price_mode: PriceMode;
  stock_quantity: number;
  in_stock: boolean;
  min_bulk_order: string | null;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HeroSlide {
  id: string;
  label: string;
  detail: string;
  image_url: string;
  image_path?: string;
}

export interface SiteSettings {
  id: number;
  shop_name: string;
  owner_name: string;
  phone: string;
  whatsapp: string;
  email: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  opening_hours: string;
  map_embed_url: string;
  hero_intro: string;
  about_heading: string;
  about_body: string;
  hero_slides?: HeroSlide[] | null;
  updated_at?: string;
}

export interface UserRoleRow {
  user_id: string;
  email?: string;
  full_name: string;
  username: string | null;
  role: UserRoleType;
  is_active: boolean;
  created_at?: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'custom' | 'none';
}

export interface TableCheckResult {
  table: string;
  exists: boolean;
  error?: string;
}

export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  format: string;
  savedPercent: number;
}

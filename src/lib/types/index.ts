// ─── Enums ───────────────��───────────────────────────────��────────────────────

export type PropertyType =
  | 'apartment' | 'house' | 'villa' | 'maisonette' | 'bungalow'
  | 'bedsitter' | 'studio' | 'townhouse' | 'penthouse'
  | 'commercial' | 'land' | 'office' | 'warehouse'

export type ListingType = 'sale' | 'rent' | 'short_let'

export type PropertyStatus = 'active' | 'pending' | 'sold' | 'rented' | 'inactive'

export type TenureType = 'freehold' | 'leasehold' | '99_year_lease' | '999_year_lease'

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded'

export type FurnishingType = 'furnished' | 'semi-furnished' | 'unfurnished'

export type Language = 'en' | 'sw'

// ─── Database entities ─────────���────────────────────────────���─────────────────

export interface Profile {
  id: string
  full_name: string | null
  phone_number: string | null
  avatar_url: string | null
  is_agent: boolean
  is_verified: boolean
  preferred_lang: Language
  notification_prefs: { sms: boolean; email: boolean }
  saved_searches: SavedSearch[]
  created_at: string
  updated_at: string
}

export interface Agent {
  id: string
  profile_id: string
  agency_name: string | null
  earb_license_number: string | null
  bio: string | null
  bio_sw: string | null
  specializations: PropertyType[] | null
  counties_served: number[] | null
  rating: number
  review_count: number
  verified_agent: boolean
  whatsapp_number: string | null
  website_url: string | null
  logo_url: string | null
  county: string | null
  mpesa_phone: string | null
  created_at: string
  updated_at: string
  // Joined
  profile?: Profile
}

// ─── Property image (joined from property_images table) ───────────────────────

export interface PropertyImage {
  id: string
  url: string
  thumbnail_url: string | null
  is_primary: boolean
  sort_order: number
}

// ─── Agent joined inside a property query ─────────────────────────────────────

export interface PropertyAgent {
  id: string
  agency_name: string | null
  mpesa_phone: string | null
  whatsapp_number: string | null
  verified: boolean
  rating: number
  users?: {
    full_name: string | null
    phone: string | null
    avatar_url: string | null
  } | null
}

// ─── Property (matches actual DB columns) ───��────────────────────────────────

export interface Property {
  id: string
  title: string
  listing_type: ListingType
  property_type: PropertyType
  status: PropertyStatus

  // Pricing
  price_kes: number | null
  rent_per_month_kes: number | null
  rent_advance_months: number | null
  deposit_amount_kes: number | null

  // Location — county is a plain VARCHAR, no FK join
  county: string | null
  sub_county: string | null
  estate_name: string | null
  address: string | null
  nearest_landmark: string | null
  latitude: number | null
  longitude: number | null

  // Specs
  bedrooms: number | null
  bathrooms: number | null
  car_spaces: number | null
  house_size_sqm: number | null
  plot_size_acres: number | null

  // Legal / features
  title_deed_type: string | null
  ardhisasa_verified: boolean
  water_source: string | null
  power_backup: string | null
  security_features: string[] | null
  has_servant_quarters: boolean
  has_dsq: boolean
  is_furnished: boolean
  is_featured: boolean

  // Contact
  whatsapp_contact: string | null
  created_at: string

  // Joined — Supabase JS returns relations as arrays even for many-to-one FKs
  property_images?: PropertyImage[]
  agents?: PropertyAgent[] | null
}

export interface Inquiry {
  id: string
  property_id: string
  sender_id: string | null
  agent_id: string | null
  full_name: string
  email: string | null
  phone_number: string
  message: string | null
  preferred_lang: Language
  viewing_date: string | null
  status: 'new' | 'replied' | 'closed'
  created_at: string
}

export interface MpesaTransaction {
  id: string
  user_id: string | null
  property_id: string | null
  merchant_request_id: string | null
  checkout_request_id: string | null
  mpesa_receipt_number: string | null
  transaction_type: string
  amount: number
  phone_number: string
  status: PaymentStatus
  result_code: number | null
  result_desc: string | null
  created_at: string
  updated_at: string
}

export interface AgentReview {
  id: string
  agent_id: string
  reviewer_id: string | null
  rating: number
  comment: string | null
  created_at: string
  reviewer?: Profile
}

// ─── Search / Filters ─────────────────────────────────────────────────────────

export interface PropertyFilters {
  listing_type?: ListingType
  property_type?: PropertyType[]
  county?: string
  neighborhood?: string   // maps to estate_name in DB
  min_price?: number
  max_price?: number
  min_bedrooms?: number
  max_bedrooms?: number
  min_bathrooms?: number
  furnishing?: FurnishingType
  amenities?: string[]
  featured?: boolean      // maps to is_featured in DB
  ardhisasa_verified?: boolean  // sale listings only — Ardhisasa title deed verified
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'oldest' | 'most_viewed'
  page?: number
  limit?: number
}

export interface SavedSearch {
  id: string
  name: string
  filters: PropertyFilters
  created_at: string
}

export interface AISearchResult {
  filters: PropertyFilters
  explanation: string
  explanation_sw?: string
  suggestions?: string[]
}

// ─── M-Pesa ──────────────────────────────────────��───────────────────────────

export interface MpesaStkPushRequest {
  phone_number: string   // 254XXXXXXXXX
  amount: number         // KES
  account_ref: string
  description: string
  property_id?: string
  transaction_type: string
}

export interface MpesaStkPushResponse {
  success: boolean
  checkout_request_id?: string
  message: string
}

// ─── SMS ────────────────────────────────────────────���────────────────────────

export interface SmsRequest {
  to: string | string[]  // 254XXXXXXXXX
  message: string
  alert_type: string
  user_id?: string
}

// ─── Map ────────��──────────────────────────────���─────────────────────────────

export interface MapViewState {
  latitude: number
  longitude: number
  zoom: number
}

export const NAIROBI_CENTER: MapViewState = {
  latitude: -1.286389,
  longitude: 36.817223,
  zoom: 12,
}

// ─── API responses ───────────────────��────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  limit: number
  total_pages: number
}

export interface ApiError {
  error: string
  code?: string
}

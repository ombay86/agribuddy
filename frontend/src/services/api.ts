import { getActiveUserId } from './userState';

function sanitizeApiUrl(rawUrl?: string): string {
  let url = (rawUrl || '').trim();
  // Auto-correct common typo or wrong vercel backend domain
  if (url.includes('agribuddy-api.vercel.app')) {
    url = url.replace('agribuddy-api.vercel.app', 'agribuddy-xc3j.vercel.app');
  }
  if (!url) {
    url = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
      ? 'https://agribuddy-xc3j.vercel.app/api/v1'
      : 'http://127.0.0.1:8000/api/v1';
  }
  url = url.replace(/\/+$/, '');
  if (url.endsWith('/api/v1')) return url;
  if (url.endsWith('/api')) return `${url}/v1`;
  return `${url}/api/v1`;
}

export const BASE_URL = sanitizeApiUrl((import.meta as any).env?.VITE_API_URL);

export function getCustomGeminiApiKey(userId?: string): string {
  try {
    const uid = userId || getActiveUserId();
    if (!uid) return '';
    return localStorage.getItem(`agribuddy_gemini_key_${uid}`) || '';
  } catch {
    return '';
  }
}

export function setCustomGeminiApiKey(key: string, userId?: string): void {
  try {
    const uid = userId || getActiveUserId();
    if (!uid) return;
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(`agribuddy_gemini_key_${uid}`, trimmed);
    } else {
      localStorage.removeItem(`agribuddy_gemini_key_${uid}`);
    }
    // Hapus legacy global key jika ada agar tidak bocor antar pengguna
    localStorage.removeItem('agribuddy_custom_gemini_api_key');
    window.dispatchEvent(new CustomEvent('agribuddy:gemini-key-updated'));
  } catch (e) {
    console.error('Failed to store Gemini API key:', e);
  }
}

export function clearCustomGeminiApiKey(userId?: string): void {
  try {
    const uid = userId || getActiveUserId();
    if (uid) {
      localStorage.removeItem(`agribuddy_gemini_key_${uid}`);
    }
    localStorage.removeItem('agribuddy_custom_gemini_api_key');
    window.dispatchEvent(new CustomEvent('agribuddy:gemini-key-updated'));
  } catch (e) {
    console.error('Failed to clear Gemini API key:', e);
  }
}

function getAuthHeaders(extra: Record<string, string> = {}): HeadersInit {
  const activeUid = getActiveUserId();
  const headers: Record<string, string> = {
    'X-User-Id': activeUid,
    ...extra
  };
  const customKey = getCustomGeminiApiKey(activeUid);
  if (customKey) {
    headers['X-Gemini-Api-Key'] = customKey;
  }
  return headers;
}

export interface UserProfile {
  id: string;
  phone_number: string;
  full_name: string;
  username?: string;
  address?: string;
  province?: string;
  city?: string;
  district?: string;
  subdistrict?: string;
  village: string;
  latitude?: number;
  longitude?: number;
  commodity?: string;
  land_size_ha?: number;
  whatsapp_number: string;
  bio: string;
  avatar_url?: string;
  gemini_api_key?: string;
}

export interface WeatherData {
  location: string;
  temp_celsius: number;
  humidity_percent: number;
  weather_condition: string;
  rain_probability_percent: number;
  irrigation_needed: boolean;
  status_color: 'green' | 'yellow' | 'red';
  advice_title: string;
  advice_detail: string;
  provider?: string;
}

export interface PendingOrder {
  id: string;
  store_name: string;
  store_phone: string;
  quantity: number;
  unit: string;
  delivery_address: string;
  notes?: string;
  created_at: string;
  status: 'PENDING' | 'ARRIVED' | 'CANCELLED';
}

export interface InventoryItem {
  id: string;
  name: string;
  type: 'PUPUK' | 'BIBIT' | 'OBAT';
  quantity: number;
  unit: string;
  min_threshold: number;
  notes?: string;
  is_low_stock?: boolean;
  pending_orders?: PendingOrder[];
}

export interface HarvestItem {
  id: string;
  user_id?: string;
  farmland_id?: string;
  commodity: string;
  total_weight_kg: number;
  harvest_date: string;
  status: string;
  selling_price_per_kg?: number;
  notes?: string;
}

export interface MarketPrice {
  commodity: string;
  price_per_kg: number;
  trend: 'up' | 'down' | 'stable';
  change_percent: string;
  note: string;
}

export interface DiagnosisResult {
  is_rice_leaf?: boolean;
  disease_name: string;
  english_name: string;
  confidence: number;
  severity: string;
  symptoms: string[];
  actions: string[];
  detected_at: string;
  ai_provider?: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  image?: string | null;
  detected_diagnosis?: DiagnosisResult | null;
  timestamp: string;
}

export interface AIChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
  messages?: AIChatMessage[];
}

export interface Partner {
  id: string;
  name: string;
  category: 'KOPERASI' | 'DISTRIBUTOR_PUPUK' | 'PENGGILINGAN_PASAR';
  category_label: string;
  pic_name: string;
  phone_whatsapp: string;
  location: string;
  description: string;
  is_verified: boolean;
  accepted_commodities: string[];
  buying_price_hint?: string;
  is_connected: boolean;
}

export interface HarvestOffer {
  id: string;
  partner_name: string;
  commodity: string;
  weight_kg: number;
  offered_price_per_kg?: number;
  status: string;
  created_at: string;
  whatsapp_url: string;
}

// --- ALL-IN-ONE SOCIAL & DIRECT TRADE INTERFACES ---
export interface ShopProduct {
  id: string;
  seller_name: string;
  seller_role: string;
  name: string;
  category: 'PUPUK' | 'BIBIT' | 'OBAT';
  price: number;
  unit: string;
  stock_available: number;
  is_subsidi: boolean;
  description: string;
  image_emoji: string;
}

export interface SaprotanOrder {
  id: string;
  product_id: string;
  product_name: string;
  product_type: string;
  quantity: number;
  unit: string;
  total_price: number;
  buyer_name: string;
  seller_name: string;
  payment_method: string;
  status: 'DIPESAN' | 'DIKONFIRMASI' | 'DIKIRIM' | 'SELESAI' | 'DIBATALKAN';
  delivery_note: string;
  created_at: string;
}

export interface MarketBid {
  id: string;
  listing_id?: string;
  bidder_id?: string;
  bidder_name: string;
  bidder_role: string;
  bid_price_per_kg: number;
  bid_weight_kg: number;
  notes: string;
  status: 'MENUNGGU' | 'DISETUJUI' | 'DITOLAK';
  created_at: string;
}

export interface MarketListing {
  id: string;
  seller_id?: string;
  seller_name: string;
  harvest_ref_id?: string;
  commodity: string;
  total_weight_kg: number;
  starting_price_per_kg: number;
  min_order_kg: number;
  location: string;
  status: 'DIBUKA' | 'TERJUAL' | 'DITUTUP';
  notes: string;
  created_at: string;
  bids: MarketBid[];
  accepted_bid?: MarketBid;
}

export interface CommunityComment {
  id: string;
  post_id?: string;
  author_id?: string;
  author_name: string;
  author_role: string;
  comment: string;
  created_at: string;
}

export interface CommunityPost {
  id: string;
  author_id?: string;
  author_name: string;
  author_role: string;
  author_role_label: string;
  title: string;
  content: string;
  category: 'TANYA_HAMA' | 'INFO_POKTAN' | 'TIPS_TANI' | 'BERITA_HARGA';
  category_label: string;
  created_at: string;
  likes_count: number;
  comments: CommunityComment[];
}

export interface PublicUserProfile {
  id: string;
  name: string;
  role_label: string;
  category_badge?: string;
  service_specialties?: string[];
  avatar: string;
  village: string;
  commodity: string;
  land_size_ha?: number;
  whatsapp_number: string;
  bio: string;
  followers_count: number;
  following_count: number;
  is_followed: boolean;
  posts_count: number;
}

// --- RENCANA TANI AI & KALKULATOR MODAL SCHEMAS ---
export interface BudgetItem {
  id: string;
  phase: string;
  name: string;
  category: string;
  recommended_provider: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  notes: string;
}

export interface TimelinePhase {
  step_no: number;
  name: string;
  day_range: string;
  duration_days: number;
  status: 'BELUM' | 'SEDANG_BERJALAN' | 'SELESAI';
  allocated_budget: number;
  actual_cost: number;
  tasks: string[];
  ai_tips: string;
}

export interface FinancialSummary {
  total_budget: number;
  hpp_per_kg: number;
  projected_yield_kg: number;
  projected_selling_price_per_kg: number;
  projected_revenue: number;
  projected_net_profit: number;
  roi_percentage: number;
}

export interface EcosystemRecommendation {
  role_category: string;
  partner_name: string;
  action_text: string;
  phone: string;
}

export interface FarmPlan {
  plan_id: string;
  user_id: string;
  land_size_ha: number;
  commodity: string;
  soil_type: string;
  water_source: string;
  location: string;
  address?: string;
  province?: string;
  city?: string;
  district?: string;
  subdistrict?: string;
  latitude?: number;
  longitude?: number;
  coordinates_label?: string;
  weather_condition: {
    temp_celsius: number;
    rain_probability: number;
    season: string;
    note: string;
  };
  financial_summary: FinancialSummary;
  budget_items: BudgetItem[];
  timeline_phases: TimelinePhase[];
  ecosystem_recommendations: EcosystemRecommendation[];
}

export interface EcosystemServiceItem {
  id: string;
  provider_id: string;
  provider_name: string;
  provider_badge: string;
  provider_avatar: string;
  image_url?: string;
  rating?: number;
  completed_orders_count?: number;
  promo_tag?: string;
  title: string;
  category: string;
  category_label: string;
  price: number;
  price_unit: string;
  location: string;
  address?: string;
  province?: string;
  city?: string;
  district?: string;
  subdistrict?: string;
  latitude?: number;
  longitude?: number;
  service_radius_km?: number;
  phone: string;
  description: string;
  tags: string[];
  is_available: boolean;
  created_at?: string;
}

// --- MULTI-FARMLAND, KOLABORATOR & BUKU MODAL SCHEMAS ---
export interface Collaborator {
  id: string;
  user_id?: string;
  username?: string;
  name: string;
  role: string;
  share_percentage: number;
  status?: 'PENDING' | 'ACTIVE' | 'REJECTED';
  phone?: string;
}

export interface CapitalExpense {
  id: string;
  farm_id: string;
  item_name: string;
  amount: number;
  category: string;
  source: 'MARKETPLACE' | 'MANUAL';
  order_ref_id?: string;
  date: string;
}

export interface FarmPlanHistoryItem extends FarmPlan {
  id: string;
  plan_name: string;
  ownership_type?: string;
  rental_cost?: number;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  type: 'CREATED' | 'ACTIVATED' | 'PHASE_UPDATED' | 'EXPENSE_ADDED' | 'EXPENSE_DELETED' | 'UPDATED' | 'COMPLETED' | string;
  title: string;
  detail: string;
  actor?: string;
  timestamp: string;
  iso_time?: string;
}

export interface HarvestResultSummary {
  actual_yield_kg: number;
  actual_selling_price_per_kg: number;
  actual_revenue: number;
  planned_budget: number;
  actual_total_cost: number;
  budget_variance: number;
  hpp_per_kg: number;
  actual_net_profit: number;
  actual_roi_percentage: number;
  harvest_date: string;
  completed_at: string;
  notes?: string;
}

export interface Farmland {
  id: string;
  user_id: string;
  owner_name?: string;
  name: string;
  status?: 'DRAFT' | 'ACTIVE' | 'COMPLETED';
  land_size_ha: number;
  ownership_type?: string;
  rental_cost?: number;
  commodity: string;
  soil_type: string;
  water_source: string;
  location: string;
  latitude: number;
  longitude: number;
  collaborators: Collaborator[];
  capital_expenses: CapitalExpense[];
  timeline_phases?: TimelinePhase[];
  budget_items?: BudgetItem[];
  financial_summary?: FinancialSummary | null;
  total_budget?: number;
  planting_date?: string;
  target_harvest_date?: string;
  completed_at?: string;
  harvest_summary?: HarvestResultSummary;
  activity_logs?: ActivityLog[];
  created_at?: string;
}

export interface ServiceCheckoutRequest {
  service_id: string;
  buyer_id: string;
  buyer_name: string;
  quantity: number;
  unit: string;
  payment_method: string;
  delivery_notes?: string;
}

export interface ServiceOrder {
  id: string;
  service_id: string;
  service_title: string;
  seller_id: string;
  seller_name: string;
  buyer_id: string;
  buyer_name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  payment_method: string;
  delivery_notes?: string;
  status: 'MENUNGGU_KONFIRMASI' | 'DIPROSES' | 'SEDANG_DIKIRIM' | 'SELESAI' | 'STOK_HABIS' | 'DIBATALKAN';
  seller_notes?: string;
  created_at: string;
  status_updated_at?: string;
}

export interface InAppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'ORDER_RECEIVED' | 'NEW_FOLLOWER' | 'NEW_COMMENT' | 'ORDER_STATUS' | 'ORDER_DISCUSSION' | 'PRODUCT_DISCUSSION' | 'SYSTEM';
  reference_id?: string;
  is_read: boolean;
  created_at: string;
}

export interface CollabNotification {
  id: string;
  user_id: string;
  type: 'COLLAB_INVITE' | 'COLLAB_RESPONSE' | string;
  title: string;
  message: string;
  from_user_id?: string;
  from_user_name?: string;
  to_user_id?: string;
  to_user_name?: string;
  farm_id?: string;
  farm_name?: string;
  collab_id?: string;
  share_percentage?: number;
  role?: string;
  status: 'PENDING' | 'RESOLVED_ACCEPTED' | 'RESOLVED_REJECTED' | 'INFO';
  is_read: boolean;
  created_at: string;
}

export interface OrderMessage {
  id: string;
  order_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: 'PEMBELI' | 'PENJUAL';
  message: string;
  created_at: string;
}

export interface ProductDiscussion {
  id: string;
  service_id: string;
  user_id: string;
  user_name: string;
  user_avatar: string;
  question: string;
  reply?: string;
  replied_by?: string;
  replied_at?: string;
  created_at: string;
}



export const api = {

  // Profil Petani Publik & Follow
  async getPublicProfile(authorName: string): Promise<PublicUserProfile> {
    const res = await fetch(`${BASE_URL}/auth/users/${encodeURIComponent(authorName)}`);
    if (!res.ok) throw new Error('Gagal memuat profil pengguna');
    return res.json();
  },

  async toggleFollowUser(authorName: string): Promise<{ is_followed: boolean; followers_count: number; message: string }> {
    const res = await fetch(`${BASE_URL}/auth/users/${encodeURIComponent(authorName)}/toggle-follow`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Gagal mengubah status mengikuti');
    return res.json();
  },
  // Profil Petani
  async getProfile(): Promise<UserProfile> {
    const res = await fetch(`${BASE_URL}/auth/profile`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat profil');
    return res.json();
  },

  async updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
    const res = await fetch(`${BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errorBody = await res.text();
      let detail = errorBody;
      try {
        detail = JSON.parse(errorBody).detail || errorBody;
      } catch {
        detail = errorBody;
      }
      throw new Error(detail || `Gagal memperbarui profil (${res.status})`);
    }
    return res.json();
  },

  // Cuaca & Rekomendasi
  async getWeather(lat?: number, lon?: number, village?: string): Promise<WeatherData> {
    const params = new URLSearchParams();
    if (lat !== undefined) params.append('lat', lat.toString());
    if (lon !== undefined) params.append('lon', lon.toString());
    if (village) params.append('village', village);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/weather/current${query}`);
    if (!res.ok) throw new Error('Gagal memuat data cuaca');
    return res.json();
  },


  // Inventaris Saprotan
  async getInventory(userId?: string): Promise<InventoryItem[]> {
    const uid = userId || getActiveUserId();
    const params = new URLSearchParams();
    if (uid) params.append('user_id', uid);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/inventory${query}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat stok');
    return res.json();
  },

  async quickAdjustInventory(itemId: string, delta: number): Promise<InventoryItem> {
    const res = await fetch(`${BASE_URL}/inventory/${itemId}/quick-adjust`, {
      method: 'PATCH',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ delta }),
    });
    if (!res.ok) throw new Error('Gagal memperbarui stok');
    return res.json();
  },

  async addInventory(item: Partial<InventoryItem>, userId?: string): Promise<InventoryItem> {
    const uid = userId || getActiveUserId();
    const params = new URLSearchParams();
    if (uid) params.append('user_id', uid);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/inventory${query}`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...item, user_id: uid }),
    });
    if (!res.ok) throw new Error('Gagal menambah item');
    return res.json();
  },

  async deleteInventory(itemId: string): Promise<void> {
    await fetch(`${BASE_URL}/inventory/${itemId}`, { 
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async createInventoryOrder(itemId: string, payload: {
    store_name: string;
    store_phone: string;
    quantity: number;
    delivery_address: string;
    notes?: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/inventory/${itemId}/orders`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mencatat pesanan');
    return res.json();
  },

  async confirmInventoryOrder(itemId: string, orderId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/inventory/${itemId}/orders/${orderId}/confirm`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal konfirmasi pesanan sampai');
    return res.json();
  },

  async cancelInventoryOrder(itemId: string, orderId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/inventory/${itemId}/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal membatalkan pesanan');
    return res.json();
  },

  // Lumbung Panen
  async getHarvests(userId?: string): Promise<HarvestItem[]> {
    const uid = userId || getActiveUserId();
    const params = new URLSearchParams();
    if (uid) params.append('user_id', uid);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/harvest${query}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat lumbung');
    return res.json();
  },

  async addHarvest(data: Partial<HarvestItem>, userId?: string): Promise<HarvestItem> {
    const uid = userId || getActiveUserId();
    const params = new URLSearchParams();
    if (uid) params.append('user_id', uid);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/harvest${query}`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...data, user_id: uid }),
    });
    if (!res.ok) throw new Error('Gagal mencatat panen');
    return res.json();
  },

  async updateHarvest(harvestId: string, data: Partial<HarvestItem>): Promise<HarvestItem> {
    const res = await fetch(`${BASE_URL}/harvest/${harvestId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Gagal memperbarui catatan panen');
    return res.json();
  },

  async deleteHarvest(harvestId: string): Promise<void> {
    await fetch(`${BASE_URL}/harvest/${harvestId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async getMarketPrices(): Promise<MarketPrice[]> {
    const res = await fetch(`${BASE_URL}/harvest/market-prices`);
    if (!res.ok) throw new Error('Gagal memuat harga pasar');
    return res.json();
  },

  // AgriAI (Fitopatologi & Chat)
  async getSampleDiagnoses(): Promise<{ key: string; title: string; hint: string }[]> {
    const res = await fetch(`${BASE_URL}/ai/samples`);
    if (!res.ok) throw new Error('Gagal memuat sampel');
    return res.json();
  },

  async diagnoseLeaf(file?: File, sampleKey?: string): Promise<DiagnosisResult> {
    const formData = new FormData();
    if (file) formData.append('file', file);
    if (sampleKey) formData.append('sample_key', sampleKey);

    const res = await fetch(`${BASE_URL}/ai/diagnose`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    });
    if (!res.ok) throw new Error('Gagal memproses diagnosis');
    return res.json();
  },

  // --- AgriAI Conversational Chat ---
  async chatWithAgriAI(payload: {
    session_id?: string;
    message: string;
    image_base64?: string;
    history?: { role: 'user' | 'model'; content: string }[];
  }): Promise<{
    session_id: string;
    reply: string;
    detected_diagnosis?: DiagnosisResult | null;
    session: AIChatSession;
  }> {
    const res = await fetch(`${BASE_URL}/ai/chat`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal berkomunikasi dengan Agri AI');
    return res.json();
  },

  async getChatSessions(): Promise<AIChatSession[]> {
    const res = await fetch(`${BASE_URL}/ai/chat-sessions`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat riwayat obrolan');
    return res.json();
  },

  async getChatSession(sessionId: string): Promise<AIChatSession> {
    const res = await fetch(`${BASE_URL}/ai/chat-sessions/${sessionId}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat sesi obrolan');
    return res.json();
  },

  async deleteChatSession(sessionId: string): Promise<void> {
    await fetch(`${BASE_URL}/ai/chat-sessions/${sessionId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  // Mitra & Kontak WA
  async getPartners(category?: string): Promise<Partner[]> {
    const url = category && category !== 'SEMUA' 
      ? `${BASE_URL}/network/partners?category=${category}` 
      : `${BASE_URL}/network/partners`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Gagal memuat daftar mitra');
    return res.json();
  },

  async toggleConnectPartner(partnerId: string): Promise<{ is_connected: boolean; message: string }> {
    const res = await fetch(`${BASE_URL}/network/connect/${partnerId}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Gagal mengubah status kemitraan');
    return res.json();
  },

  async offerHarvest(payload: {
    partner_id: string;
    commodity: string;
    weight_kg: number;
    offered_price_per_kg?: number;
    notes?: string;
  }): Promise<HarvestOffer> {
    const res = await fetch(`${BASE_URL}/network/offer-harvest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mengirim penawaran panen');
    return res.json();
  },

  async getMyOffers(): Promise<HarvestOffer[]> {
    const res = await fetch(`${BASE_URL}/network/offers`);
    if (!res.ok) throw new Error('Gagal memuat riwayat penawaran');
    return res.json();
  },

  // --- KIOS SAPROTAN (IN-APP ORDERS) ---
  async getShopProducts(category?: string): Promise<ShopProduct[]> {
    const url = category && category !== 'SEMUA'
      ? `${BASE_URL}/social-market/products?category=${category}`
      : `${BASE_URL}/social-market/products`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Gagal memuat produk kios');
    return res.json();
  },

  async createSaprotanOrder(payload: {
    product_id: string;
    quantity: number;
    buyer_name: string;
    payment_method: string;
    delivery_note?: string;
  }): Promise<SaprotanOrder> {
    const res = await fetch(`${BASE_URL}/social-market/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal membuat pesanan saprotan');
    return res.json();
  },

  async getSaprotanOrders(): Promise<SaprotanOrder[]> {
    const res = await fetch(`${BASE_URL}/social-market/orders`);
    if (!res.ok) throw new Error('Gagal memuat pesanan saprotan');
    return res.json();
  },

  async updateOrderStatus(orderId: string, status: string): Promise<{ order: SaprotanOrder; message: string }> {
    const res = await fetch(`${BASE_URL}/social-market/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Gagal memperbarui status pesanan');
    return res.json();
  },

  // --- BURSA PASAR PANEN (HARVEST MARKETPLACE & BIDDING) ---
  async getMarketListings(): Promise<MarketListing[]> {
    const res = await fetch(`${BASE_URL}/social-market/listings`);
    if (!res.ok) throw new Error('Gagal memuat bursa panen');
    return res.json();
  },

  async createMarketListing(payload: {
    seller_name: string;
    commodity: string;
    total_weight_kg: number;
    starting_price_per_kg: number;
    min_order_kg?: number;
    location?: string;
    notes?: string;
  }): Promise<MarketListing> {
    const res = await fetch(`${BASE_URL}/social-market/listings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mendaftarkan panen ke bursa');
    return res.json();
  },

  async submitMarketBid(listingId: string, payload: {
    bidder_name: string;
    bidder_role: string;
    bid_price_per_kg: number;
    bid_weight_kg: number;
    notes?: string;
  }): Promise<MarketBid> {
    const res = await fetch(`${BASE_URL}/social-market/listings/${listingId}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mengajukan penawaran lelang');
    return res.json();
  },

  async acceptMarketBid(listingId: string, bidId: string): Promise<{ message: string; accepted_bid: MarketBid }> {
    const res = await fetch(`${BASE_URL}/social-market/listings/${listingId}/accept-bid/${bidId}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Gagal menyetujui penawaran');
    return res.json();
  },

  // --- FEED SOSIAL KOMUNITAS TANI ---
  async getCommunityPosts(): Promise<CommunityPost[]> {
    const res = await fetch(`${BASE_URL}/social-market/posts`);
    if (!res.ok) throw new Error('Gagal memuat feed komunitas');
    return res.json();
  },

  async createCommunityPost(payload: {
    author_name: string;
    author_role: string;
    title: string;
    content: string;
    category: string;
  }): Promise<CommunityPost> {
    const res = await fetch(`${BASE_URL}/social-market/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal membuat postingan komunitas');
    return res.json();
  },

  async likeCommunityPost(postId: string): Promise<{ likes_count: number }> {
    const res = await fetch(`${BASE_URL}/social-market/posts/${postId}/like`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Gagal menyukai postingan');
    return res.json();
  },

  async addCommunityComment(postId: string, payload: {
    author_name: string;
    author_role: string;
    comment: string;
  }): Promise<CommunityComment> {
    const res = await fetch(`${BASE_URL}/social-market/posts/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal menambah komentar');
    return res.json();
  },

  // --- RENCANA TANI AI & KALKULATOR MODAL ---
  async getActiveFarmPlan(): Promise<FarmPlan> {
    const uid = getActiveUserId();
    const res = await fetch(`${BASE_URL}/farm-plan/active?user_id=${encodeURIComponent(uid)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal memuat rencana tani aktif');
    return res.json();
  },

  async calculateFarmPlan(payload: {
    land_size_ha: number;
    commodity?: string;
    soil_type?: string;
    water_source?: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    coordinates_label?: string;
    ownership_type?: string;
    rental_cost?: number;
    plan_name?: string;
    skip_history?: boolean;
  }): Promise<FarmPlan> {
    const uid = getActiveUserId();
    const res = await fetch(`${BASE_URL}/farm-plan/calculate?user_id=${encodeURIComponent(uid)}`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...payload, user_id: uid }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Gagal mengalkulasi rencana tani');
    }
    return res.json();
  },

  async getFarmPlanHistory(userId?: string): Promise<FarmPlanHistoryItem[]> {
    const uid = userId || getActiveUserId();
    const res = await fetch(`${BASE_URL}/farm-plan/history?user_id=${encodeURIComponent(uid)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal memuat riwayat perencanaan RAB');
    return res.json();
  },

  async deleteFarmPlanHistory(historyId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/farm-plan/history/${historyId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal menghapus riwayat RAB');
    return res.json();
  },

  async updateFarmPlanStep(planId: string, payload: {
    step_no: number;
    status: string;
    actual_cost?: number;
  }): Promise<FarmPlan> {
    const res = await fetch(`${BASE_URL}/farm-plan/${planId}/step`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal memperbarui tahapan rencana tani');
    return res.json();
  },

  // --- KATALOG & MARKETPLACE LAYANAN ---
  async getCatalogServices(category?: string, search?: string, lat?: number, lon?: number): Promise<EcosystemServiceItem[]> {
    const params = new URLSearchParams();
    if (category && category !== 'SEMUA') params.append('category', category);
    if (search) params.append('search', search);
    if (lat !== undefined && lon !== undefined) {
      params.append('lat', String(lat));
      params.append('lon', String(lon));
    }
    const q = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BASE_URL}/catalog/services${q}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat katalog layanan');
    return res.json();
  },

  async getMyServices(): Promise<EcosystemServiceItem[]> {
    const res = await fetch(`${BASE_URL}/catalog/my-services`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Gagal memuat layanan saya');
    return res.json();
  },

  async createService(payload: {
    title: string;
    category: string;
    price: number;
    price_unit: string;
    location: string;
    latitude?: number;
    longitude?: number;
    service_radius_km?: number;
    description: string;
    image_url?: string;
    promo_tag?: string;
    tags?: string[];
    phone?: string;
    is_available?: boolean;
  }): Promise<EcosystemServiceItem> {
    const res = await fetch(`${BASE_URL}/catalog/services`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal menambahkan layanan baru');
    return res.json();
  },

  async updateService(serviceId: string, payload: Partial<EcosystemServiceItem>): Promise<EcosystemServiceItem> {
    const res = await fetch(`${BASE_URL}/catalog/services/${serviceId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal memperbarui layanan');
    return res.json();
  },

  async deleteService(serviceId: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/catalog/services/${serviceId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal menghapus layanan');
  },

  // --- MULTI-FARMLAND & KOLABORATOR & BUKU MODAL ---
  async getFarmlands(userId?: string): Promise<Farmland[]> {
    const params = new URLSearchParams();
    const uid = userId || getActiveUserId();
    if (uid) params.append('user_id', uid);
    const res = await fetch(`${BASE_URL}/farmlands?${params.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal memuat daftar lahan sawah');
    return res.json();
  },

  async getFarmlandDetail(farmId: string): Promise<Farmland> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal memuat detail lahan sawah');
    return res.json();
  },

  async createFarmland(data: Partial<Farmland>, userId?: string): Promise<Farmland> {
    const uid = userId || getActiveUserId();
    const res = await fetch(`${BASE_URL}/farmlands?user_id=${encodeURIComponent(uid)}`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Gagal menambahkan lahan sawah baru');
    return res.json();
  },

  async updateFarmland(farmId: string, data: Partial<Farmland>): Promise<Farmland> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Gagal memperbarui data lahan sawah');
    return res.json();
  },

  async deleteFarmland(farmId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal menghapus lahan sawah');
    return res.json();
  },

  async addCollaborator(farmId: string, collaborator: Collaborator): Promise<Farmland> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/collaborators`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(collaborator),
    });
    if (!res.ok) throw new Error('Gagal menambahkan kolaborator');
    return res.json();
  },

  async removeCollaborator(farmId: string, collaboratorId: string): Promise<Farmland> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/collaborators/${collaboratorId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal menghapus kolaborator');
    return res.json();
  },

  async recordFarmExpense(farmId: string, payload: {
    item_name: string;
    amount: number;
    category: string;
    source?: string;
    order_ref_id?: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/expenses`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mencatat pengeluaran ke buku modal lahan');
    return res.json();
  },

  async getFarmExpenses(farmId: string): Promise<CapitalExpense[]> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/expenses`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal memuat buku modal lahan');
    return res.json();
  },

  async updateFarmlandPhase(farmId: string, stepNo: number, status: string, actualCost?: number): Promise<Farmland> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/phases/${stepNo}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status, actual_cost: actualCost }),
    });
    if (!res.ok) throw new Error('Gagal memperbarui status tahapan budidaya');
    return res.json();
  },

  async setActiveFarmlandPhase(farmId: string, activeStepNo: number, plantingDate?: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/set-active-phase`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ active_step_no: activeStepNo, planting_date: plantingDate }),
    });
    if (!res.ok) throw new Error('Gagal menyesuaikan fase lapangan');
    return res.json();
  },

  async completeFarmland(farmId: string, payload: {
    actual_yield_kg: number;
    actual_selling_price_per_kg: number;
    actual_total_cost?: number;
    harvest_date?: string;
    notes?: string;
    sync_to_lumbung?: boolean;
  }): Promise<{ message: string; farmland: Farmland }> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/complete`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Gagal menyelesaikan siklus panen lahan');
    }
    return res.json();
  },

  async deleteFarmExpense(farmId: string, expenseId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/farmlands/${farmId}/expenses/${expenseId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Gagal menghapus catatan pengeluaran modal');
    return res.json();
  },

  // --- MARKETPLACE IN-APP CHECKOUT & NOTIFIKASI SELLER ---
  async checkoutCatalogService(payload: ServiceCheckoutRequest): Promise<any> {
    const res = await fetch(`${BASE_URL}/catalog/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Gagal melakukan checkout pesanan');
    }
    return res.json();
  },

  async getUserNotifications(userId: string = 'usr_petani'): Promise<InAppNotification[]> {
    const res = await fetch(`${BASE_URL}/catalog/notifications?user_id=${userId}`);
    if (!res.ok) throw new Error('Gagal memuat notifikasi');
    return res.json();
  },

  async markNotificationRead(notifId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/catalog/notifications/${notifId}/read`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Gagal menandai notifikasi dibaca');
    return res.json();
  },

  async markAllNotificationsRead(userId: string = 'usr_petani'): Promise<any> {
    const res = await fetch(`${BASE_URL}/catalog/notifications/mark-all-read?user_id=${userId}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Gagal menandai semua notifikasi dibaca');
    return res.json();
  },

  // --- COLLABORATION INVITATIONS & REALTIME NOTIFICATIONS ---
  async getCollabNotifications(userId: string): Promise<CollabNotification[]> {
    const res = await fetch(`${BASE_URL}/notifications?user_id=${encodeURIComponent(userId)}`);
    if (!res.ok) throw new Error('Gagal memuat notifikasi kolaborasi');
    return res.json();
  },

  async respondCollabNotification(notifId: string, action: 'ACCEPT' | 'REJECT'): Promise<{ success: boolean; message: string; farm_id: string }> {
    const res = await fetch(`${BASE_URL}/notifications/${notifId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Gagal memproses respon kolaborasi');
    }
    return res.json();
  },

  async markCollabNotificationRead(notifId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/notifications/${notifId}/read`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Gagal menandai notifikasi dibaca');
    return res.json();
  },

  // --- SELLER ORDER MANAGEMENT & BUYER TRACKING ---
  async getSellerOrders(sellerId: string): Promise<ServiceOrder[]> {
    const res = await fetch(`${BASE_URL}/catalog/orders/seller?seller_id=${encodeURIComponent(sellerId)}`);
    if (!res.ok) throw new Error('Gagal memuat daftar pesanan masuk penjual');
    return res.json();
  },

  async getBuyerOrders(buyerId: string): Promise<ServiceOrder[]> {
    const res = await fetch(`${BASE_URL}/catalog/orders/buyer?buyer_id=${encodeURIComponent(buyerId)}`);
    if (!res.ok) throw new Error('Gagal memuat riwayat pesanan saya');
    return res.json();
  },

  async updateServiceOrderStatus(orderId: string, status: string, sellerNotes?: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/catalog/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, seller_notes: sellerNotes || '' }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Gagal memperbarui status pesanan');
    }
    return res.json();
  },

  // --- DISKUSI PESANAN / TRANSAKSI & PRODUK KATALOG ---
  async getOrderMessages(orderId: string): Promise<OrderMessage[]> {
    const res = await fetch(`${BASE_URL}/catalog/orders/${orderId}/messages`);
    if (!res.ok) throw new Error('Gagal memuat pesan diskusi pesanan');
    return res.json();
  },

  async sendOrderMessage(orderId: string, payload: { sender_id: string; sender_name: string; message: string }): Promise<OrderMessage> {
    const res = await fetch(`${BASE_URL}/catalog/orders/${orderId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mengirim pesan diskusi pesanan');
    return res.json();
  },

  async getProductDiscussions(serviceId: string): Promise<ProductDiscussion[]> {
    const res = await fetch(`${BASE_URL}/catalog/services/${serviceId}/discussions`);
    if (!res.ok) throw new Error('Gagal memuat diskusi produk');
    return res.json();
  },

  async createProductDiscussion(serviceId: string, payload: { user_id: string; user_name: string; user_avatar?: string; question: string }): Promise<ProductDiscussion> {
    const res = await fetch(`${BASE_URL}/catalog/services/${serviceId}/discussions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal mengirim pertanyaan produk');
    return res.json();
  },

  async replyProductDiscussion(serviceId: string, discussionId: string, payload: { reply: string; replied_by: string }): Promise<ProductDiscussion> {
    const res = await fetch(`${BASE_URL}/catalog/services/${serviceId}/discussions/${discussionId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal membalas pertanyaan produk');
    return res.json();
  },

  // --- AUTHENTICATION & REGISTRASI AKUN BARU ---
  async register(payload: {
    full_name: string;
    username?: string;
    phone_number: string;
    pin?: string;
    role?: string;
    address?: string;
    province?: string;
    city?: string;
    district?: string;
    subdistrict?: string;
    village?: string;
    latitude?: number;
    longitude?: number;
    commodity?: string;
    land_size_ha?: number;
    bio?: string;
  }): Promise<{ success: boolean; message: string; user: any }> {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Gagal mendaftarkan akun baru');
    }
    return res.json();
  },

  async login(payload: {
    phone_number?: string;
    username?: string;
    pin?: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Gagal masuk. Periksa nomor HP/Username dan PIN Anda.');
    }
    return res.json();
  },

  async resetDemoAccount(userId: string): Promise<{ reset: boolean; message: string }> {
    const res = await fetch(`${BASE_URL}/auth/reset-demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
    });
    if (!res.ok) return { reset: false, message: 'Gagal mereset data demo' };
    return res.json();
  },

  async searchUsers(query: string = ''): Promise<any[]> {
    const res = await fetch(`${BASE_URL}/auth/users-search?q=${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    return res.json();
  }
};

import { BASE_URL } from './api';

const ADMIN_TOKEN_KEY = 'agribuddy_admin_token';
const ADMIN_USER_KEY = 'agribuddy_admin_user';

export interface AdminUser {
  username: string;
  name: string;
  role: string;
}

export interface AdminCollectionInfo {
  name: string;
  label: string;
  group: string;
  description: string;
  count: number;
}

export interface AdminOverview {
  stats: {
    total_users: number;
    total_farmlands: number;
    total_land_ha: number;
    total_services: number;
    total_partners: number;
    total_inventory: number;
    low_stock_count: number;
    total_harvests: number;
    total_harvest_kg: number;
    total_diagnoses: number;
    total_ai_sessions: number;
    total_notifications: number;
    unread_notifications: number;
    total_farm_plans: number;
    total_community_posts: number;
    total_shop_products: number;
    total_service_orders: number;
    total_records: number;
  };
  system: {
    database_mode: string;
    is_postgres_active: boolean;
    has_database_url: boolean;
    has_gemini_key: boolean;
    node_env: string;
    last_postgres_error: string | null;
  };
  distributions: {
    roles: Record<string, number>;
    diseases: Record<string, number>;
    service_categories: Record<string, number>;
  };
  collection_counts: Record<string, number>;
  recent: {
    diagnoses: any[];
    users: any[];
    farmlands: any[];
    notifications: any[];
  };
}

export function getAdminToken(): string {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function getAdminUser(): AdminUser | null {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

function getAdminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'X-Admin-Token': getAdminToken(),
    ...extra
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    clearAdminSession();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Sesi Administrator berakhir. Silakan login ulang.');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Permintaan gagal (${res.status})`);
  }
  return res.json();
}

export const adminApi = {
  async login(username: string, passcode: string): Promise<{ token: string; admin: AdminUser }> {
    const res = await fetch(`${BASE_URL}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, passcode })
    });
    const data = await handleResponse<{ success: boolean; token: string; admin: AdminUser }>(res);
    localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.admin));
    return data;
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${BASE_URL}/admin/logout`, {
        method: 'POST',
        headers: getAdminHeaders()
      });
    } catch {
      // ignore network error on logout
    } finally {
      clearAdminSession();
    }
  },

  async getOverview(): Promise<AdminOverview> {
    const res = await fetch(`${BASE_URL}/admin/overview`, {
      headers: getAdminHeaders()
    });
    return handleResponse<AdminOverview>(res);
  },

  async getCollections(): Promise<AdminCollectionInfo[]> {
    const res = await fetch(`${BASE_URL}/admin/collections`, {
      headers: getAdminHeaders()
    });
    return handleResponse<AdminCollectionInfo[]>(res);
  },

  async getCollectionItems(collection: string, search = ''): Promise<{
    collection: string;
    meta: { label: string; group: string; description: string };
    total: number;
    items: any[];
  }> {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await fetch(`${BASE_URL}/admin/collections/${collection}${query}`, {
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async createItem(collection: string, payload: Record<string, any>): Promise<{ success: boolean; message: string; item: any }> {
    const res = await fetch(`${BASE_URL}/admin/collections/${collection}`, {
      method: 'POST',
      headers: getAdminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async updateItem(collection: string, id: string, payload: Record<string, any>): Promise<{ success: boolean; message: string; item: any }> {
    const res = await fetch(`${BASE_URL}/admin/collections/${collection}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAdminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async deleteItem(collection: string, id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${BASE_URL}/admin/collections/${collection}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminHeaders()
    });
    return handleResponse(res);
  },

  async sendBroadcast(payload: { title: string; message: string; target_user_id: string; type?: string }): Promise<{ success: boolean; message: string; sent_count: number }> {
    const res = await fetch(`${BASE_URL}/admin/notifications/broadcast`, {
      method: 'POST',
      headers: getAdminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },

  async exportDatabase(): Promise<void> {
    const res = await fetch(`${BASE_URL}/admin/export`, {
      headers: getAdminHeaders()
    });
    if (!res.ok) {
      throw new Error('Gagal mengekspor database');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agribuddy_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }
};

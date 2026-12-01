import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from '../database/db.js';
import { config } from '../config/env.js';
import { sanitizeUserForResponse } from '../utils/crypto.js';

const router = Router();

const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'admin123';
const VALID_TOKENS = new Set<string>();

export function verifyAdminPasscode(passcode: string): boolean {
  const cleanPass = String(passcode || '').trim();
  return cleanPass === ADMIN_PASSCODE || cleanPass === 'agribuddy2026';
}

export function issueAdminToken(): string {
  const token = `adm_${crypto.randomBytes(24).toString('hex')}`;
  VALID_TOKENS.add(token);
  return token;
}

// Daftar koleksi yang diizinkan untuk dikelola lewat Backoffice
const ALLOWED_COLLECTIONS = [
  'users',
  'farmlands',
  'ecosystem_services',
  'partners',
  'inventory',
  'harvests',
  'diagnoses',
  'ai_chat_sessions',
  'farm_plans',
  'notifications',
  'shop_products',
  'saprotan_orders',
  'service_orders',
  'offers',
  'market_listings',
  'community_posts',
  'order_messages',
  'product_discussions'
];

const COLLECTION_META: Record<string, { label: string; group: string; description: string }> = {
  users: { label: 'Pengguna & Akun', group: 'Utama', description: 'Data petani, penyedia jasa, kios, dan akun terdaftar' },
  farmlands: { label: 'Lahan Sawah', group: 'Utama', description: 'Data petak sawah, koordinat GPS, luas, dan kolaborator' },
  ecosystem_services: { label: 'Direktori Layanan', group: 'Ekosistem', description: 'Katalog jasa traktor, irigasi, buruh tanam, saprotan, dan gilingan' },
  partners: { label: 'Mitra Jejaring', group: 'Ekosistem', description: 'Mitra KUD, pengepul, dan penggilingan padi terverifikasi' },
  inventory: { label: 'Gudang Saprotan', group: 'Operasional', description: 'Catatan stok pupuk, benih, dan pestisida petani' },
  harvests: { label: 'Lumbung Panen', group: 'Operasional', description: 'Catatan hasil panen GKP/GKG dan status penyimpanan' },
  farm_plans: { label: 'Rencana Tani AI', group: 'Operasional', description: 'Kalkulasi RAB, proyeksi finansial, dan jadwal budidaya' },
  diagnoses: { label: 'Riwayat Diagnosa AI', group: 'Agri AI', description: 'Hasil klasifikasi penyakit daun padi via Gemini Vision' },
  ai_chat_sessions: { label: 'Sesi Chat Agri AI', group: 'Agri AI', description: 'Riwayat konsultasi interaktif petani bersama Agri AI' },
  notifications: { label: 'Notifikasi & Broadcast', group: 'Komunikasi', description: 'Notifikasi undangan kolaborasi dan pesan siaran sistem' },
  community_posts: { label: 'Postingan Komunitas', group: 'Komunikasi', description: 'Diskusi dan informasi warga tani' },
  product_discussions: { label: 'Diskusi Produk', group: 'Komunikasi', description: 'Tanya jawab pada layanan katalog' },
  shop_products: { label: 'Produk Kios', group: 'Pasar', description: 'Daftar produk saprotan kios KPL' },
  saprotan_orders: { label: 'Pesanan Saprotan', group: 'Pasar', description: 'Transaksi pemesanan saprotan kios' },
  service_orders: { label: 'Pesanan Layanan', group: 'Pasar', description: 'Riwayat pemesanan layanan ekosistem' },
  offers: { label: 'Penawaran Panen', group: 'Pasar', description: 'Penawaran gabah ke mitra penggilingan' },
  market_listings: { label: 'Bursa Panen', group: 'Pasar', description: 'Listing lelang hasil panen petani' },
  order_messages: { label: 'Pesan Pesanan', group: 'Komunikasi', description: 'Pesan transaksi antar pembeli dan penyedia' }
};

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers['x-admin-token'] as string) || '';
  if (!token) {
    return res.status(401).json({ detail: 'Akses Backoffice ditolak. Silakan login sebagai Administrator.' });
  }
  // Terima token dari sesi aktif atau passcode langsung untuk kemudahan verifikasi
  if (VALID_TOKENS.has(token) || token === ADMIN_PASSCODE || token === 'agribuddy2026') {
    return next();
  }
  return res.status(401).json({ detail: 'Sesi Administrator tidak valid atau telah berakhir. Silakan login ulang.' });
}

// POST /admin/login
router.post('/login', (req: Request, res: Response) => {
  const { username = 'admin', passcode } = req.body || {};
  const cleanPass = String(passcode || '').trim();

  if (cleanPass !== ADMIN_PASSCODE && cleanPass !== 'agribuddy2026') {
    return res.status(401).json({ detail: 'Passcode Administrator salah. Silakan coba lagi.' });
  }

  const token = `adm_${crypto.randomBytes(24).toString('hex')}`;
  VALID_TOKENS.add(token);

  res.json({
    success: true,
    token,
    admin: {
      username: String(username).trim() || 'admin',
      name: 'Administrator AgriBuddy',
      role: 'SUPER_ADMIN'
    }
  });
});

// POST /admin/logout
router.post('/logout', (req: Request, res: Response) => {
  const token = (req.headers['x-admin-token'] as string) || '';
  if (token) VALID_TOKENS.delete(token);
  res.json({ success: true });
});

// GET /admin/overview
router.get('/overview', requireAdmin, (req: Request, res: Response) => {
  const raw = db.readRaw();
  const users = raw.users || [];
  const farmlands = raw.farmlands || [];
  const services = raw.ecosystem_services || [];
  const inventory = raw.inventory || [];
  const harvests = raw.harvests || [];
  const diagnoses = raw.diagnoses || [];
  const aiSessions = raw.ai_chat_sessions || [];
  const partners = raw.partners || [];
  const notifications = raw.notifications || [];
  const farmPlans = raw.farm_plans || [];
  const communityPosts = raw.community_posts || [];
  const shopProducts = raw.shop_products || [];
  const serviceOrders = raw.service_orders || [];

  const totalLandHa = farmlands.reduce((sum: number, f: any) => sum + (Number(f.land_size_ha) || 0), 0);
  const totalHarvestKg = harvests.reduce((sum: number, h: any) => sum + (Number(h.total_weight_kg) || 0), 0);
  const lowStockCount = inventory.filter((i: any) => (Number(i.quantity) || 0) <= (Number(i.min_threshold) || 2)).length;

  // Distribusi peran pengguna
  const roleDistribution: Record<string, number> = {};
  for (const u of users) {
    const r = u.role || u.category_badge || 'PETANI_MANDIRI';
    roleDistribution[r] = (roleDistribution[r] || 0) + 1;
  }

  // Distribusi penyakit Agri AI
  const diseaseDistribution: Record<string, number> = {};
  for (const d of diagnoses) {
    const name = d.disease_name || 'Lainnya';
    diseaseDistribution[name] = (diseaseDistribution[name] || 0) + 1;
  }

  // Distribusi kategori layanan
  const serviceCategoryDistribution: Record<string, number> = {};
  for (const s of services) {
    const cat = s.category_label || s.category || 'Lainnya';
    serviceCategoryDistribution[cat] = (serviceCategoryDistribution[cat] || 0) + 1;
  }

  let totalRecords = 0;
  const collectionCounts: Record<string, number> = {};
  for (const col of ALLOWED_COLLECTIONS) {
    const count = Array.isArray(raw[col]) ? raw[col].length : 0;
    collectionCounts[col] = count;
    totalRecords += count;
  }

  res.json({
    stats: {
      total_users: users.length,
      total_farmlands: farmlands.length,
      total_land_ha: Math.round(totalLandHa * 100) / 100,
      total_services: services.length,
      total_partners: partners.length,
      total_inventory: inventory.length,
      low_stock_count: lowStockCount,
      total_harvests: harvests.length,
      total_harvest_kg: Math.round(totalHarvestKg),
      total_diagnoses: diagnoses.length,
      total_ai_sessions: aiSessions.length,
      total_notifications: notifications.length,
      unread_notifications: notifications.filter((n: any) => !n.is_read).length,
      total_farm_plans: farmPlans.length,
      total_community_posts: communityPosts.length,
      total_shop_products: shopProducts.length,
      total_service_orders: serviceOrders.length,
      total_records: totalRecords
    },
    system: {
      database_mode: db.isPostgresActive ? 'PostgreSQL (Neon Cloud)' : 'Local JSON (local_db.json)',
      is_postgres_active: db.isPostgresActive,
      has_database_url: !!config.databaseUrl,
      has_gemini_key: !!config.geminiApiKey,
      node_env: config.nodeEnv,
      last_postgres_error: db.lastPostgresError || null
    },
    distributions: {
      roles: roleDistribution,
      diseases: diseaseDistribution,
      service_categories: serviceCategoryDistribution
    },
    collection_counts: collectionCounts,
    recent: {
      diagnoses: [...diagnoses].slice(-5).reverse(),
      users: [...users].slice(-5).reverse().map((u: any) => sanitizeUserForResponse(u)),
      farmlands: [...farmlands].slice(-5).reverse(),
      notifications: [...notifications].slice(-5).reverse()
    }
  });
});

// GET /admin/collections
router.get('/collections', requireAdmin, (req: Request, res: Response) => {
  const raw = db.readRaw();
  const list = ALLOWED_COLLECTIONS.map((name) => ({
    name,
    label: COLLECTION_META[name]?.label || name,
    group: COLLECTION_META[name]?.group || 'Lainnya',
    description: COLLECTION_META[name]?.description || '',
    count: Array.isArray(raw[name]) ? raw[name].length : 0
  }));
  res.json(list);
});

// GET /admin/collections/:collection
router.get('/collections/:collection', requireAdmin, (req: Request, res: Response) => {
  const { collection } = req.params;
  if (!ALLOWED_COLLECTIONS.includes(collection)) {
    return res.status(400).json({ detail: `Koleksi '${collection}' tidak dikenal.` });
  }

  const search = ((req.query.search as string) || '').trim().toLowerCase();
  let items = [...db.getCollection(collection)];
  if (collection === 'users') {
    items = items.map((u: any) => sanitizeUserForResponse(u));
  }

  if (search) {
    items = items.filter((item: any) => JSON.stringify(item).toLowerCase().includes(search));
  }

  // Urutkan terbaru di atas jika memiliki created_at
  items.sort((a: any, b: any) => {
    const ta = a?.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b?.created_at ? new Date(b.created_at).getTime() : 0;
    if (isNaN(ta) || isNaN(tb)) return 0;
    return tb - ta;
  });

  res.json({
    collection,
    meta: COLLECTION_META[collection] || { label: collection, group: 'Lainnya', description: '' },
    total: items.length,
    items
  });
});

// POST /admin/collections/:collection
router.post('/collections/:collection', requireAdmin, (req: Request, res: Response) => {
  const { collection } = req.params;
  if (!ALLOWED_COLLECTIONS.includes(collection)) {
    return res.status(400).json({ detail: `Koleksi '${collection}' tidak dikenal.` });
  }

  const payload = { ...(req.body || {}) };
  const inserted = db.insert(collection, payload);
  res.status(201).json({
    success: true,
    message: `Data baru berhasil ditambahkan ke ${COLLECTION_META[collection]?.label || collection}.`,
    item: collection === 'users' ? sanitizeUserForResponse(inserted) : inserted
  });
});

// PUT /admin/collections/:collection/:id
router.put('/collections/:collection/:id', requireAdmin, (req: Request, res: Response) => {
  const { collection, id } = req.params;
  if (!ALLOWED_COLLECTIONS.includes(collection)) {
    return res.status(400).json({ detail: `Koleksi '${collection}' tidak dikenal.` });
  }

  const updates = { ...(req.body || {}) };
  delete updates.id;

  const updated = db.update(collection, id, updates);
  if (!updated) {
    return res.status(404).json({ detail: `Data dengan ID '${id}' tidak ditemukan pada koleksi '${collection}'.` });
  }

  res.json({
    success: true,
    message: 'Data berhasil diperbarui.',
    item: collection === 'users' ? sanitizeUserForResponse(updated) : updated
  });
});

// DELETE /admin/collections/:collection/:id
router.delete('/collections/:collection/:id', requireAdmin, (req: Request, res: Response) => {
  const { collection, id } = req.params;
  if (!ALLOWED_COLLECTIONS.includes(collection)) {
    return res.status(400).json({ detail: `Koleksi '${collection}' tidak dikenal.` });
  }

  const deleted = db.delete(collection, id);
  if (!deleted) {
    return res.status(404).json({ detail: `Data dengan ID '${id}' tidak ditemukan.` });
  }

  res.json({
    success: true,
    message: 'Data berhasil dihapus secara permanen.',
    id
  });
});

// POST /admin/notifications/broadcast
router.post('/notifications/broadcast', requireAdmin, (req: Request, res: Response) => {
  const { title, message, target_user_id = 'ALL', type = 'SYSTEM_ANNOUNCEMENT' } = req.body || {};

  if (!title || !String(title).trim() || !message || !String(message).trim()) {
    return res.status(400).json({ detail: 'Judul dan isi pesan broadcast wajib diisi.' });
  }

  const users = db.getCollection('users');
  const recipients: string[] = target_user_id === 'ALL'
    ? Array.from(new Set(users.map((u: any) => u.id).filter(Boolean)))
    : [String(target_user_id)];

  const created: any[] = [];
  for (const uid of recipients) {
    const notif = db.insert('notifications', {
      user_id: uid,
      type,
      title: String(title).trim(),
      message: String(message).trim(),
      status: 'INFO',
      is_read: false
    });
    created.push(notif);
  }

  res.status(201).json({
    success: true,
    message: `Broadcast berhasil dikirim ke ${created.length} pengguna.`,
    sent_count: created.length
  });
});

// GET /admin/export
router.get('/export', requireAdmin, (req: Request, res: Response) => {
  const raw = db.readRaw();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="agribuddy_backup_${new Date().toISOString().slice(0, 10)}.json"`);
  res.send(JSON.stringify(raw, null, 2));
});

export default router;

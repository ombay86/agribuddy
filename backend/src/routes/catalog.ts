import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db } from '../database/db.js';

const router = Router();

const CATEGORY_LABELS: Record<string, string> = {
  "JASA_TRAKTOR": "Jasa Olah Tanah",
  "JASA_PENGAIRAN": "Jasa Pengairan",
  "JASA_TENAGA_KERJA": "Tenaga Kerja Tani",
  "SAPROTAN": "Pupuk & Benih",
  "HASIL_PANEN": "Penyerapan Panen",
  "PASCA_PANEN": "Jasa Pasca Panen"
};

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// GET /services (Direktori Layanan Ekosistem)
router.get('/services', (req: Request, res: Response) => {
  const category = req.query.category as string;
  const search = req.query.search as string;
  const userLat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
  const userLon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;
  const activeUserId = (req.headers['x-user-id'] as string) || (req.query.user_id as string) || '';

  const services = db.getCollection("ecosystem_services");
  const results = [];

  for (const s of services) {
    if (category && category !== 'SEMUA' && s.category !== category) {
      continue;
    }
    if (search) {
      const q = search.toLowerCase();
      const titleMatch = (s.title || '').toLowerCase().includes(q);
      const descMatch = (s.description || '').toLowerCase().includes(q);
      const provMatch = (s.provider_name || '').toLowerCase().includes(q);
      const locMatch = (s.location || '').toLowerCase().includes(q);
      const tagMatch = (s.tags || []).some((t: string) => t.toLowerCase().includes(q));
      if (!(titleMatch || descMatch || provMatch || locMatch || tagMatch)) {
        continue;
      }
    }

    // Filter batasan radius jangkauan layanan (kecuali untuk pemilik layanan itu sendiri)
    const radiusKm = Number(s.service_radius_km) || 0;
    const isOwner = activeUserId && s.provider_id === activeUserId;
    if (
      !isOwner &&
      radiusKm > 0 &&
      userLat !== undefined &&
      userLon !== undefined &&
      !isNaN(userLat) &&
      !isNaN(userLon) &&
      s.latitude !== undefined &&
      s.longitude !== undefined
    ) {
      const dist = calculateDistanceKm(userLat, userLon, Number(s.latitude), Number(s.longitude));
      if (dist > radiusKm) {
        continue;
      }
    }

    results.push(s);
  }

  res.json(results);
});

// GET /my-services
router.get('/my-services', (req: Request, res: Response) => {
  const activeUserId = (req.headers['x-user-id'] as string) || (req.query.user_id as string) || 'usr_petani';
  const services = db.getCollection("ecosystem_services");
  const userServices = services.filter((s: any) => s.provider_id === activeUserId);
  res.json(userServices);
});

// POST /services
router.post('/services', (req: Request, res: Response) => {
  const activeUserId = (req.headers['x-user-id'] as string) || (req.query.user_id as string) || 'usr_petani';
  const payload = req.body;
  const users = db.getCollection("users");
  const user = users.find((u: any) => u.id === activeUserId);

  const providerName = user?.full_name || "Pengguna AgriBuddy";
  const providerBadge = user?.category_badge || user?.role_label || "Penyedia Jasa";
  const providerPhone = payload.phone || user?.whatsapp_number || user?.phone_number || "08123456789";

  const avatarMap: Record<string, string> = {
    "JASA_TRAKTOR": "/icons/petani.svg",
    "JASA_PENGAIRAN": "/icons/petani.svg",
    "JASA_TENAGA_KERJA": "/icons/petani.svg",
    "SAPROTAN": "/icons/petani.svg",
    "HASIL_PANEN": "/icons/petani.svg",
    "PASCA_PANEN": "/icons/petani.svg"
  };
  const avatar = avatarMap[payload.category] || "/icons/petani.svg";

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  "JASA_TRAKTOR": "https://images.unsplash.com/photo-1594771804886-a933bb2d609b?auto=format&fit=crop&w=600&q=80",
  "JASA_PENGAIRAN": "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=600&q=80",
  "JASA_TENAGA_KERJA": "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=600&q=80",
  "SAPROTAN": "https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&w=600&q=80",
  "HASIL_PANEN": "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80",
  "PASCA_PANEN": "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=600&q=80"
};

  const itemData = {
    id: `srv_${crypto.randomBytes(4).toString('hex')}`,
    provider_id: activeUserId,
    provider_name: providerName,
    provider_badge: providerBadge,
    provider_avatar: avatar,
    image_url: payload.image_url || DEFAULT_CATEGORY_IMAGES[payload.category] || DEFAULT_CATEGORY_IMAGES["JASA_TRAKTOR"],
    rating: 5.0,
    completed_orders_count: 0,
    title: payload.title,
    category: payload.category,
    category_label: CATEGORY_LABELS[payload.category] || "Layanan Ekosistem",
    price: Number(payload.price) || 0,
    price_unit: payload.price_unit,
    location: payload.location || (user?.village || "Lokasi Layanan"),
    address: payload.address || "",
    province: payload.province || "",
    city: payload.city || "",
    district: payload.district || "",
    subdistrict: payload.subdistrict || "",
    latitude: payload.latitude !== undefined ? Number(payload.latitude) : undefined,
    longitude: payload.longitude !== undefined ? Number(payload.longitude) : undefined,
    service_radius_km: payload.service_radius_km !== undefined ? Math.max(0, Number(payload.service_radius_km)) : 15,
    phone: providerPhone,
    description: payload.description,
    tags: payload.tags || [],
    is_available: payload.is_available !== undefined ? payload.is_available : true,
    created_at: new Date().toISOString()
  };

  const inserted = db.insert("ecosystem_services", itemData);

  db.insert("notifications", {
    user_id: activeUserId,
    type: 'SERVICE_PUBLISHED',
    title: `Layanan Diterbitkan: ${itemData.title}`,
    message: `Layanan Anda aktif di ${itemData.location} (${itemData.service_radius_km > 0 ? `radius ${itemData.service_radius_km} km` : 'semua wilayah'}). Klik untuk melihat di Direktori Layanan.`,
    reference_id: inserted.id,
    target_url: '/layanan',
    status: 'INFO',
    is_read: false
  });

  res.json(inserted);
});

// PUT /services/:serviceId
router.put('/services/:serviceId', (req: Request, res: Response) => {
  const { serviceId } = req.params;
  const activeUserId = (req.headers['x-user-id'] as string) || (req.query.user_id as string) || '';
  const payload = req.body;
  const services = db.getCollection("ecosystem_services");
  const service = services.find((s: any) => s.id === serviceId);

  if (!service) {
    return res.status(404).json({ detail: "Layanan tidak ditemukan." });
  }

  if (activeUserId && activeUserId !== 'usr_admin' && service.provider_id && service.provider_id !== activeUserId) {
    return res.status(403).json({ detail: "Anda tidak memiliki izin untuk mengubah layanan milik pengguna lain." });
  }

  const updates: Record<string, any> = { ...payload };
  delete updates.id;
  delete updates.provider_id;
  if (updates.category) {
    updates.category_label = CATEGORY_LABELS[updates.category] || "Layanan Ekosistem";
  }

  const updated = db.update("ecosystem_services", serviceId, updates);
  res.json(updated);
});

// DELETE /services/:serviceId
router.delete('/services/:serviceId', (req: Request, res: Response) => {
  const { serviceId } = req.params;
  const activeUserId = (req.headers['x-user-id'] as string) || (req.query.user_id as string) || '';
  const services = db.getCollection("ecosystem_services");
  const service = services.find((s: any) => s.id === serviceId);

  if (!service) {
    return res.status(404).json({ detail: "Layanan tidak ditemukan." });
  }

  if (activeUserId && activeUserId !== 'usr_admin' && service.provider_id && service.provider_id !== activeUserId) {
    return res.status(403).json({ detail: "Anda tidak memiliki izin untuk menghapus layanan milik pengguna lain." });
  }

  db.delete("ecosystem_services", serviceId);
  res.json({ status: "success", message: "Layanan berhasil dihapus dari direktori." });
});

export default router;

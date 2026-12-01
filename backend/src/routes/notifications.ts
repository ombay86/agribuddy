import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db } from '../database/db.js';
import { sanitizeFarmCollaborators } from './farmlands.js';

const router = Router();

const isUserJoko = (uid: string) => uid === 'usr_petani' || uid === 'usr_001' || uid === 'pak_joko';

const sanitizeNotification = (n: any) => ({
  ...n,
  title: (n.title || '').replace(/\p{Extended_Pictographic}/gu, '').replace(/[👤🛒💬✅🔔🌾🚜💧🏪🚚]/gu, '').replace(/\s+/g, ' ').trim()
});

// GET /notifications?user_id=...
router.get('/', (req: Request, res: Response) => {
  const userId = req.query.user_id as string;
  const allNotifs = db.getCollection("notifications");

  if (!userId) {
    return res.json(allNotifs.map(sanitizeNotification).reverse());
  }

  const userNotifs = allNotifs.filter(
    (n: any) => n.user_id === userId || (isUserJoko(userId) && isUserJoko(n.user_id))
  );

  // Tambahkan pengingat otomatis dari stok menipis (Buku Tani) bila belum ada
  const inventory = db.getCollection("inventory").filter(
    (item: any) => item.user_id === userId || (isUserJoko(userId) && (!item.user_id || isUserJoko(item.user_id)))
  );
  const lowStockItems = inventory.filter((i: any) => Number(i.quantity) <= Number(i.min_threshold ?? 2));
  const syntheticNotifs: any[] = [];

  if (lowStockItems.length > 0) {
    const names = lowStockItems.slice(0, 2).map((i: any) => `${i.name} (${i.quantity} ${i.unit})`).join(', ');
    syntheticNotifs.push({
      id: `sys_lowstock_${userId}_${lowStockItems.length}`,
      user_id: userId,
      type: 'LOW_STOCK',
      title: `Stok Saprotan Menipis (${lowStockItems.length} item)`,
      message: `${names} mendekati batas minimum. Klik untuk segera cek Gudang Saprotan & pesan restock.`,
      target_url: '/buku-tani',
      status: 'INFO',
      is_read: false,
      created_at: new Date().toISOString()
    });
  }

  // Pengingat fase aktif lahan berjalan
  const activeFarms = db.getCollection("farmlands").filter(
    (f: any) =>
      (f.user_id === userId || (isUserJoko(userId) && isUserJoko(f.user_id))) &&
      f.status !== 'DRAFT' &&
      f.status !== 'COMPLETED'
  );
  if (activeFarms.length > 0) {
    const firstFarm = activeFarms[0];
    const runningPhase = (firstFarm.timeline_phases || []).find((p: any) => p.status === 'SEDANG_BERJALAN');
    if (runningPhase) {
      syntheticNotifs.push({
        id: `sys_phase_${firstFarm.id}_${runningPhase.step_no}`,
        user_id: userId,
        type: 'FARM_PHASE',
        title: `Fase Berjalan: ${firstFarm.name}`,
        message: `${runningPhase.name} (${runningPhase.day_range}) sedang aktif. Klik untuk pantau progres & buku modal.`,
        farm_id: firstFarm.id,
        target_url: `/rencana?tab=kontrol&farm_id=${firstFarm.id}`,
        status: 'INFO',
        is_read: false,
        created_at: firstFarm.updated_at || new Date().toISOString()
      });
    }
  }

  // Sort descending by created_at
  const combined = [...userNotifs, ...syntheticNotifs];
  combined.sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  res.json(combined.map(sanitizeNotification));
});

// POST /notifications/:notifId/respond
router.post('/:notifId/respond', (req: Request, res: Response) => {
  const { notifId } = req.params;
  const { action } = req.body; // 'ACCEPT' | 'REJECT'

  const allNotifs = db.getCollection("notifications");
  const notif = allNotifs.find((n: any) => n.id === notifId);

  if (!notif) {
    return res.status(404).json({ detail: "Notifikasi tidak ditemukan" });
  }

  if (notif.status !== 'PENDING') {
    return res.status(400).json({ detail: "Undangan kolaborasi ini sudah pernah direspon sebelumnya." });
  }

  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === notif.farm_id);

  if (!farm) {
    return res.status(404).json({ detail: "Data lahan terkait tidak ditemukan" });
  }

  const collabs = farm.collaborators || [];
  const targetCollabIndex = collabs.findIndex((c: any) => 
    c.id === notif.collab_id || c.user_id === notif.user_id || c.name === notif.to_user_name
  );

  if (action === 'ACCEPT') {
    if (targetCollabIndex !== -1) {
      collabs[targetCollabIndex].status = 'ACTIVE';
    } else {
      collabs.push({
        id: notif.collab_id || `collab_${crypto.randomBytes(3).toString('hex')}`,
        user_id: notif.user_id,
        name: notif.to_user_name,
        role: notif.role || 'Penggarap Lahan',
        share_percentage: notif.share_percentage || 20,
        status: 'ACTIVE'
      });
    }

    const sanitized = sanitizeFarmCollaborators({
      ...farm,
      collaborators: collabs
    });
    db.update("farmlands", farm.id, { collaborators: sanitized });

    // Update notifikasi penerima
    db.update("notifications", notif.id, {
      status: 'RESOLVED_ACCEPTED',
      is_read: true
    });

    // Kirim notifikasi balasan ke pemilik lahan
    db.insert("notifications", {
      user_id: notif.from_user_id,
      type: 'COLLAB_RESPONSE',
      title: 'Undangan Kolaborasi Disetujui!',
      message: `${notif.to_user_name} telah MENERIMA undangan kolaborasi pada lahan "${farm.name}" (${notif.share_percentage}% bagi hasil).`,
      farm_id: farm.id,
      farm_name: farm.name,
      status: 'INFO',
      is_read: false
    });

    return res.json({
      success: true,
      message: `Anda telah bergabung sebagai kolaborator pada lahan ${farm.name}`,
      farm_id: farm.id
    });

  } else if (action === 'REJECT') {
    // Hapus kolaborator pending dari lahan
    const filteredCollabs = collabs.filter((c: any) => 
      !(c.id === notif.collab_id || c.user_id === notif.user_id || c.name === notif.to_user_name)
    );

    db.update("farmlands", farm.id, { collaborators: filteredCollabs });

    // Update notifikasi penerima
    db.update("notifications", notif.id, {
      status: 'RESOLVED_REJECTED',
      is_read: true
    });

    // Kirim notifikasi balasan ke pemilik lahan
    db.insert("notifications", {
      user_id: notif.from_user_id,
      type: 'COLLAB_RESPONSE',
      title: 'Undangan Kolaborasi Ditolak',
      message: `${notif.to_user_name} menolak undangan kolaborasi pada lahan "${farm.name}". Porsi persentase telah dikembalikan ke Anda.`,
      farm_id: farm.id,
      farm_name: farm.name,
      status: 'INFO',
      is_read: false
    });

    return res.json({
      success: true,
      message: `Undangan kolaborasi telah ditolak.`,
      farm_id: farm.id
    });
  } else {
    return res.status(400).json({ detail: "Aksi tidak valid, pilih ACCEPT atau REJECT" });
  }
});

// PATCH & POST /notifications/mark-all-read
const handleMarkAllRead = (req: Request, res: Response) => {
  const userId = req.query.user_id as string;
  const allNotifs = db.getCollection("notifications");
  let updatedCount = 0;
  for (const n of allNotifs) {
    if (!userId || n.user_id === userId || (isUserJoko(userId) && isUserJoko(n.user_id))) {
      if (!n.is_read) {
        db.update("notifications", n.id, { is_read: true });
        updatedCount++;
      }
    }
  }
  res.json({ success: true, updated_count: updatedCount, message: "Semua notifikasi berhasil ditandai telah dibaca." });
};

router.patch('/mark-all-read', handleMarkAllRead);
router.post('/mark-all-read', handleMarkAllRead);

// PATCH /notifications/:notifId/read
router.patch('/:notifId/read', (req: Request, res: Response) => {
  const { notifId } = req.params;
  if (notifId.startsWith('sys_')) {
    return res.json({ id: notifId, is_read: true });
  }
  const updated = db.update("notifications", notifId, { is_read: true });
  if (!updated) {
    return res.status(404).json({ detail: "Notifikasi tidak ditemukan" });
  }
  res.json(updated);
});

export default router;

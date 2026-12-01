import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db } from '../database/db.js';

const router = Router();

function formatTimeIndo(): string {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  return `${now.toLocaleDateString('id-ID', options)} WIB`;
}

const isUserJoko = (uid: string) => uid === 'usr_petani' || uid === 'usr_001' || uid === 'pak_joko';

function getOwnerName(userId: string): string {
  if (isUserJoko(userId)) return "Pak Joko";
  const users = db.getCollection("users");
  const user = users.find((u: any) => u.id === userId);
  if (user?.full_name) return user.full_name;
  if (user?.name) return user.name;
  return "Pemilik Lahan";
}

export function sanitizeFarmCollaborators(farm: any): any[] {
  if (!farm || !farm.collaborators || !Array.isArray(farm.collaborators)) return [];
  const farmUserId = farm.user_id ? String(farm.user_id).toLowerCase().trim() : '';
  const ownerName = (farm.owner_name || (isUserJoko(farmUserId) ? 'Pak Joko' : getOwnerName(farm.user_id))).toLowerCase().trim();

  const seenUserIds = new Set<string>();
  const seenNames = new Set<string>();

  if (farmUserId) {
    seenUserIds.add(farmUserId);
    if (isUserJoko(farmUserId)) {
      seenUserIds.add('usr_petani');
      seenUserIds.add('usr_001');
      seenUserIds.add('pak_joko');
    }
  }
  if (ownerName) {
    seenNames.add(ownerName);
  }

  const result: any[] = [];
  for (const c of farm.collaborators) {
    if (!c) continue;
    const cUserId = c.user_id ? String(c.user_id).toLowerCase().trim() : '';
    const cName = (c.name || '').toLowerCase().trim();
    const cRole = (c.role || '').toLowerCase();
    const cUsername = (c.username || '').toLowerCase().trim().replace(/^@/, '');

    // 1. Role menandakan pemilik
    if (cRole.includes('pemilik') || cRole.includes('pengelola utama')) continue;

    // 2. User ID cocok dengan pemilik atau kolaborator lain yang sudah terdaftar
    if (cUserId) {
      if (seenUserIds.has(cUserId)) continue;
      if (isUserJoko(farmUserId) && isUserJoko(cUserId)) continue;
    }

    // 3. Nama / Username cocok dengan pemilik atau kolaborator lain yang sudah terdaftar
    if (cName) {
      if (seenNames.has(cName)) continue;
      if (ownerName && (cName === ownerName || cName.includes(ownerName) || ownerName.includes(cName))) continue;
      if (isUserJoko(farmUserId) && cName.includes('joko')) continue;
    }
    if (cUsername) {
      if (seenNames.has(cUsername) || seenUserIds.has(cUsername)) continue;
    }

    // Catat identitas agar akun ini hanya bisa tampil satu kali
    if (cUserId) seenUserIds.add(cUserId);
    if (cName) seenNames.add(cName);
    if (cUsername) {
      seenNames.add(cUsername);
      seenUserIds.add(cUsername);
    }

    result.push(c);
  }

  return result;
}

const getDefaultPhases = (landSizeHa: number = 0.8) => {
  const scale = landSizeHa / 0.8;
  return [
    {
      step_no: 1,
      name: "Fase 1: Olah Tanah & Bajak Garu",
      day_range: "H-14 s/d H-1",
      duration_days: 14,
      status: "BELUM",
      target_cost: Math.round(960000 * scale),
      allocated_budget: Math.round(960000 * scale),
      actual_cost: 0,
      tasks: [
        "Pembersihan gulma & sisa jerami",
        "Penggenangan air macak-macak",
        "Bajak singkal I (kedalaman 20-25 cm)",
        "Garu & perataan tanah (macak-macak)",
        "Aplikasi pupuk kandang/organik 2 ton/ha"
      ],
      ai_tips: "Pastikan tanah terolah gembur sempurna dan kedalaman lumpur minimal 20 cm agar perakaran benih padi kokoh."
    },
    {
      step_no: 2,
      name: "Fase 2: Tanam Padi & Persemaian",
      day_range: "HST 1 - 15",
      duration_days: 15,
      status: "BELUM",
      target_cost: Math.round(850000 * scale),
      allocated_budget: Math.round(850000 * scale),
      actual_cost: 0,
      tasks: [
        "Persemaian benih bersertifikat (15-20 hari)",
        "Pindah tanam sistem jajar legowo (2:1 / 4:1)",
        "Jarak tanam 25x25 cm atau 20x20 cm",
        "Penyulaman bibit mati (maksimal HST 7)",
        "Pengaturan air macak-macak (1-2 cm)"
      ],
      ai_tips: "Gunakan bibit muda (umur 15-18 HSS) dengan 1-2 bibit per rumpun untuk memicu anakan produktif lebih banyak."
    },
    {
      step_no: 3,
      name: "Fase 3: Pemupukan & Perawatan Vegetatif",
      day_range: "HST 16 - 45",
      duration_days: 30,
      status: "BELUM",
      target_cost: Math.round(1650000 * scale),
      allocated_budget: Math.round(1650000 * scale),
      actual_cost: 0,
      tasks: [
        "Pemupukan susulan I (HST 7-10) Urea + NPK",
        "Penyiangan gulma mekanis (gasrok / manual)",
        "Pemupukan susulan II (HST 21-25) NPK Phonska",
        "Pemantauan hama wereng coklat & penggerek batang",
        "Pengeringan berkala (intermittent irrigation)"
      ],
      ai_tips: "Terapkan pemupukan berimbang 5:3:2 (Urea, NPK, Organik). Jangan biarkan sawah tergenang terus-menerus agar akar bernapas."
    },
    {
      step_no: 4,
      name: "Fase 4: Proteksi Hama & Generatif",
      day_range: "HST 46 - 80",
      duration_days: 35,
      status: "BELUM",
      target_cost: Math.round(950000 * scale),
      allocated_budget: Math.round(950000 * scale),
      actual_cost: 0,
      tasks: [
        "Aplikasi booster malai & kalium cair (HST 50)",
        "Pengendalian walang sangit & kepik hijau",
        "Pencegahan blas daun & hawar pelepah (fungisida)",
        "Pengairan teratur setinggi 3-5 cm saat bunting",
        "Pemasangan orang-orangan / jaring pengusir burung"
      ],
      ai_tips: "Waspadai serangan walang sangit pada fase matang susu. Semprot agen hayati Beauveria bassiana atau insektisida nabati pagi hari."
    },
    {
      step_no: 5,
      name: "Fase 5: Pengeringan & Panen Raya",
      day_range: "HST 81 - 115",
      duration_days: 35,
      status: "BELUM",
      target_cost: Math.round(2005000 * scale),
      allocated_budget: Math.round(2005000 * scale),
      actual_cost: 0,
      tasks: [
        "Pengeringan sawah total 10-14 hari sebelum panen",
        "Pemeriksaan kematangan bulir (90-95% menguning)",
        "Pemesanan mesin Combine Harvester / regu sabit",
        "Pemanenan gabah & perontokan",
        "Pengemasan karung & penimbangan GKP"
      ],
      ai_tips: "Keringkan petakan 10 hari sebelum panen untuk mempermudah operasional combine harvester dan menjaga mutu kadar air gabah."
    }
  ];
};

function enrichPhases(phases: any[], landHa: number = 0.8) {
  const defaults = getDefaultPhases(landHa);
  if (!phases || phases.length === 0) return defaults;
  return defaults.map(def => {
    const existing = phases.find((p: any) => p.step_no === def.step_no);
    if (!existing) return def;
    return {
      ...def,
      ...existing,
      allocated_budget: existing.allocated_budget ?? existing.target_cost ?? def.allocated_budget,
      tasks: (existing.tasks && existing.tasks.length > 0) ? existing.tasks : def.tasks,
      ai_tips: existing.ai_tips || def.ai_tips
    };
  });
}

function createActivityLog(
  type: 'CREATED' | 'ACTIVATED' | 'PHASE_UPDATED' | 'EXPENSE_ADDED' | 'EXPENSE_DELETED' | 'UPDATED' | 'COMPLETED',
  title: string,
  detail: string,
  actor: string = 'Petani'
) {
  return {
    id: `log_${crypto.randomBytes(3).toString('hex')}`,
    type,
    title,
    detail,
    actor,
    timestamp: formatTimeIndo(),
    iso_time: new Date().toISOString()
  };
}

function buildFallbackActivityLogs(farm: any): any[] {
  if (Array.isArray(farm.activity_logs) && farm.activity_logs.length > 0) {
    return farm.activity_logs;
  }
  const logs: any[] = [];
  const expenses = Array.isArray(farm.capital_expenses) ? farm.capital_expenses : [];
  for (const exp of expenses) {
    logs.push({
      id: `log_exp_${exp.id}`,
      type: 'EXPENSE_ADDED',
      title: `Pengeluaran Dicatat: ${exp.item_name}`,
      detail: `Nominal Rp ${(Number(exp.amount) || 0).toLocaleString('id-ID')} (${exp.category || 'UMUM'})`,
      actor: farm.owner_name || 'Petani',
      timestamp: exp.date || formatTimeIndo(),
      iso_time: farm.updated_at || farm.created_at || new Date().toISOString()
    });
  }
  logs.push({
    id: `log_init_${farm.id}`,
    type: 'CREATED',
    title: farm.status === 'DRAFT' ? 'Draft Rencana RAB Disimpan' : 'Petak Lahan Mulai Dikelola',
    detail: `${farm.name} (${farm.land_size_ha} Ha • ${farm.commodity})`,
    actor: farm.owner_name || 'Petani',
    timestamp: farm.planting_date ? `${farm.planting_date}` : formatTimeIndo(),
    iso_time: farm.created_at || new Date().toISOString()
  });
  return logs;
}

// GET /farmlands
router.get('/', (req: Request, res: Response) => {
  const userId = (req.query.user_id as string) || (req.headers['x-user-id'] as string);
  const farms = db.getCollection("farmlands");

  if (userId) {
    const userFarms = farms.filter((f: any) => 
      f.user_id === userId || 
      (isUserJoko(userId) && isUserJoko(f.user_id)) ||
      (f.collaborators && f.collaborators.some((c: any) => c.user_id === userId && c.status === 'ACTIVE'))
    );

    const enriched = userFarms.map((f: any) => {
      const sanitizedCollabs = sanitizeFarmCollaborators(f);
      if (f.collaborators && sanitizedCollabs.length !== f.collaborators.length) {
        db.update("farmlands", f.id, { collaborators: sanitizedCollabs });
      }
      return {
        ...f,
        collaborators: sanitizedCollabs,
        owner_name: f.owner_name || getOwnerName(f.user_id),
        timeline_phases: enrichPhases(f.timeline_phases, f.land_size_ha || 0.8),
        total_budget: f.total_budget || Math.round((f.land_size_ha || 0.8) * 6400000),
        activity_logs: buildFallbackActivityLogs(f)
      };
    });
    return res.json(enriched);
  }

  // Jika tidak ada userId spesifik, jangan bocorkan lahan akun lain ke publik
  return res.json([]);
});

// GET /farmlands/:farmId
router.get('/:farmId', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Data lahan sawah tidak ditemukan" });
  }
  const sanitizedCollabs = sanitizeFarmCollaborators(farm);
  if (farm.collaborators && sanitizedCollabs.length !== farm.collaborators.length) {
    db.update("farmlands", farm.id, { collaborators: sanitizedCollabs });
  }
  const enriched = {
    ...farm,
    collaborators: sanitizedCollabs,
    owner_name: farm.owner_name || getOwnerName(farm.user_id),
    timeline_phases: enrichPhases(farm.timeline_phases, farm.land_size_ha || 0.8),
    total_budget: farm.total_budget || Math.round((farm.land_size_ha || 0.8) * 6400000),
    activity_logs: buildFallbackActivityLogs(farm)
  };
  res.json(enriched);
});

// POST /farmlands
router.post('/', (req: Request, res: Response) => {
  const userId = (req.query.user_id as string) || (req.headers['x-user-id'] as string) || "usr_petani";
  const payload = req.body;

  if (!payload.land_size_ha || payload.land_size_ha <= 0) {
    return res.status(400).json({ detail: "Luas lahan harus lebih besar dari 0 Ha." });
  }

  const ownerName = payload.owner_name || getOwnerName(userId);
  const landHa = Number(payload.land_size_ha);

  let collaborators: any[] = [];
  if (payload.collaborators && Array.isArray(payload.collaborators) && payload.collaborators.length > 0) {
    collaborators = sanitizeFarmCollaborators({
      user_id: userId,
      owner_name: ownerName,
      collaborators: payload.collaborators
    });
  }

  const statusVal = payload.status || "ACTIVE";
  const initialLog = createActivityLog(
    'CREATED',
    statusVal === 'DRAFT' ? 'Draft Rencana RAB Disimpan' : 'Petak Lahan Mulai Digarap',
    `${payload.name} (${landHa} Ha • ${payload.commodity || 'Padi Sawah Inpari 32'}) — Plafon RAB Rp ${Math.round(payload.total_budget || landHa * 6400000).toLocaleString('id-ID')}`,
    ownerName
  );

  const newFarm = {
    id: `farm_${crypto.randomBytes(3).toString('hex')}`,
    user_id: userId,
    owner_name: ownerName,
    name: payload.name,
    status: statusVal,
    land_size_ha: landHa,
    ownership_type: payload.ownership_type || "MILIK_SENDIRI",
    rental_cost: payload.rental_cost !== undefined ? Number(payload.rental_cost) : 0,
    commodity: payload.commodity || "Padi Sawah Inpari 32",
    soil_type: payload.soil_type || "Lempung Berliat (Subur)",
    water_source: payload.water_source || "Irigasi Teknis Bendungan",
    location: payload.location || "Desa Sukamaju, Jawa Timur",
    latitude: payload.latitude !== undefined ? Number(payload.latitude) : -7.2504,
    longitude: payload.longitude !== undefined ? Number(payload.longitude) : 112.7512,
    collaborators,
    capital_expenses: [],
    timeline_phases: payload.timeline_phases || getDefaultPhases(landHa),
    budget_items: payload.budget_items || [],
    financial_summary: payload.financial_summary || null,
    total_budget: payload.total_budget || Math.round(landHa * 6400000),
    planting_date: payload.planting_date || new Date().toISOString().split('T')[0],
    target_harvest_date: payload.target_harvest_date || "",
    activity_logs: [initialLog],
    created_at: new Date().toISOString()
  };

  const inserted = db.insert("farmlands", newFarm);
  res.json(inserted);
});

// PUT /farmlands/:farmId
router.put('/:farmId', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const payload = req.body;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const updates: Record<string, any> = {};
  if (payload.name !== undefined) updates.name = payload.name;
  if (payload.status !== undefined) updates.status = payload.status;
  if (payload.land_size_ha !== undefined) {
    if (payload.land_size_ha <= 0) {
      return res.status(400).json({ detail: "Luas lahan harus lebih besar dari 0 Ha." });
    }
    updates.land_size_ha = Number(payload.land_size_ha);
  }
  if (payload.commodity !== undefined) updates.commodity = payload.commodity;
  if (payload.soil_type !== undefined) updates.soil_type = payload.soil_type;
  if (payload.water_source !== undefined) updates.water_source = payload.water_source;
  if (payload.location !== undefined) updates.location = payload.location;
  if (payload.latitude !== undefined) updates.latitude = Number(payload.latitude);
  if (payload.longitude !== undefined) updates.longitude = Number(payload.longitude);
  if (payload.ownership_type !== undefined) updates.ownership_type = payload.ownership_type;
  if (payload.rental_cost !== undefined) updates.rental_cost = Number(payload.rental_cost);
  if (payload.collaborators !== undefined) updates.collaborators = payload.collaborators;
  if (payload.timeline_phases !== undefined) updates.timeline_phases = payload.timeline_phases;
  if (payload.budget_items !== undefined) updates.budget_items = payload.budget_items;
  if (payload.financial_summary !== undefined) updates.financial_summary = payload.financial_summary;
  if (payload.total_budget !== undefined) updates.total_budget = payload.total_budget;
  if (payload.planting_date !== undefined) updates.planting_date = payload.planting_date;
  if (payload.target_harvest_date !== undefined) updates.target_harvest_date = payload.target_harvest_date;

  const existingLogs = buildFallbackActivityLogs(farm);
  if (payload.status === 'ACTIVE' && farm.status === 'DRAFT') {
    existingLogs.unshift(
      createActivityLog(
        'ACTIVATED',
        'Draft Diaktifkan Menjadi Lahan Garap',
        `Petak "${farm.name}" mulai dieksekusi pada modul Kontrol Tanam & Modal.`,
        farm.owner_name || 'Petani'
      )
    );
  } else if (payload.name !== undefined || payload.land_size_ha !== undefined || payload.commodity !== undefined) {
    existingLogs.unshift(
      createActivityLog(
        'UPDATED',
        'Parameter Lahan Diperbarui',
        `Data petak "${payload.name || farm.name}" (${payload.land_size_ha || farm.land_size_ha} Ha) diperbarui.`,
        farm.owner_name || 'Petani'
      )
    );
  }
  updates.activity_logs = existingLogs;

  const updated = db.update("farmlands", farmId, updates);
  res.json(updated);
});

// DELETE /farmlands/:farmId
router.delete('/:farmId', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const success = db.delete("farmlands", farmId);

  if (!success) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }
  res.json({ message: "Lahan sawah berhasil dihapus", farm_id: farmId });
});

// POST /farmlands/:farmId/set-active-phase
// Fitur untuk Petani Konvensional yang ingin langsung memulai dari fase berjalan (misal Fase 2, 3, 4, atau 5)
router.post('/:farmId/set-active-phase', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const { active_step_no, planting_date } = req.body;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const targetStep = Math.min(5, Math.max(1, Number(active_step_no) || 1));
  const currentPhases = enrichPhases(farm.timeline_phases || [], farm.land_size_ha || 0.8);

  const updatedPhases = currentPhases.map((phase: any) => {
    if (phase.step_no < targetStep) {
      return { ...phase, status: "SELESAI" };
    } else if (phase.step_no === targetStep) {
      return { ...phase, status: "SEDANG_BERJALAN" };
    } else {
      return { ...phase, status: "BELUM" };
    }
  });

  const existingLogs = buildFallbackActivityLogs(farm);
  existingLogs.unshift(
    createActivityLog(
      'PHASE_UPDATED',
      `Penyesuaian Fase Langsung ke Fase ${targetStep}`,
      `Siklus budidaya disesuaikan mulai dari Fase ${targetStep}${planting_date ? ` (Tanggal tanam: ${planting_date})` : ''}.`,
      farm.owner_name || 'Petani'
    )
  );

  const updates: Record<string, any> = {
    timeline_phases: updatedPhases,
    activity_logs: existingLogs
  };
  if (planting_date) {
    updates.planting_date = planting_date;
  }

  const updated = db.update("farmlands", farmId, updates);
  res.json({
    message: `Siklus budidaya berhasil disesuaikan! Memulai langsung dari Fase ${targetStep}.`,
    farmland: {
      ...updated,
      timeline_phases: updatedPhases
    }
  });
});

// POST /farmlands/:farmId/complete
// Menyelesaikan siklus musim tanam, mencatat hasil panen riil & laba aktual, serta mengarsipkan ke Histori
router.post('/:farmId/complete', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const payload = req.body;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const actualYieldKg = Math.max(0, Number(payload.actual_yield_kg) || 0);
  const actualSellingPrice = Math.max(0, Number(payload.actual_selling_price_per_kg) || 6800);
  const harvestDate = payload.harvest_date || new Date().toISOString().split('T')[0];
  const harvestNotes = payload.notes || '';
  const syncToLumbung = payload.sync_to_lumbung !== false;

  const expenses = Array.isArray(farm.capital_expenses) ? farm.capital_expenses : [];
  const recordedExpensesTotal = expenses.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
  const actualTotalCost = payload.actual_total_cost !== undefined && Number(payload.actual_total_cost) > 0
    ? Number(payload.actual_total_cost)
    : (recordedExpensesTotal > 0 ? recordedExpensesTotal : (farm.total_budget || Math.round((farm.land_size_ha || 0.8) * 6400000)));

  const plannedBudget = farm.total_budget || Math.round((farm.land_size_ha || 0.8) * 6400000);
  const actualRevenue = Math.round(actualYieldKg * actualSellingPrice);
  const actualNetProfit = actualRevenue - actualTotalCost;
  const actualRoi = actualTotalCost > 0 ? Math.round((actualNetProfit / actualTotalCost) * 1000) / 10 : 0;
  const hppPerKg = actualYieldKg > 0 ? Math.round(actualTotalCost / actualYieldKg) : 0;
  const budgetVariance = plannedBudget - actualTotalCost; // positif = hemat, negatif = over-budget

  const currentPhases = enrichPhases(farm.timeline_phases || [], farm.land_size_ha || 0.8);
  const completedPhases = currentPhases.map((p: any) => ({ ...p, status: 'SELESAI' }));

  const harvestSummary = {
    actual_yield_kg: actualYieldKg,
    actual_selling_price_per_kg: actualSellingPrice,
    actual_revenue: actualRevenue,
    planned_budget: plannedBudget,
    actual_total_cost: actualTotalCost,
    budget_variance: budgetVariance,
    hpp_per_kg: hppPerKg,
    actual_net_profit: actualNetProfit,
    actual_roi_percentage: actualRoi,
    harvest_date: harvestDate,
    completed_at: new Date().toISOString(),
    notes: harvestNotes
  };

  const existingLogs = buildFallbackActivityLogs(farm);
  existingLogs.unshift(
    createActivityLog(
      'COMPLETED',
      'Siklus Panen Selesai & Diarsipkan ke Histori',
      `Panen riil ${actualYieldKg.toLocaleString('id-ID')} kg @ Rp ${actualSellingPrice.toLocaleString('id-ID')}/kg • Omzet Rp ${actualRevenue.toLocaleString('id-ID')} • Laba Bersih Rp ${actualNetProfit.toLocaleString('id-ID')} (ROI ${actualRoi}%).`,
      farm.owner_name || 'Petani'
    )
  );

  const updated = db.update("farmlands", farmId, {
    status: "COMPLETED",
    timeline_phases: completedPhases,
    harvest_summary: harvestSummary,
    completed_at: new Date().toISOString(),
    activity_logs: existingLogs
  });

  // Sinkronkan ke Lumbung Panen (Buku Tani) bila diminta
  if (syncToLumbung && actualYieldKg > 0) {
    db.insert("harvests", {
      user_id: farm.user_id || 'usr_petani',
      farmland_id: farm.id,
      commodity: `Gabah Kering Panen (GKP) — ${farm.commodity}`,
      total_weight_kg: actualYieldKg,
      harvest_date: harvestDate,
      status: "TERSIMPAN",
      notes: harvestNotes || `Hasil panen ${farm.name} (${farm.land_size_ha} Ha)`
    });
  }

  // Buat notifikasi bahwa laporan panen siap diunduh di Histori
  db.insert("notifications", {
    user_id: farm.user_id || 'usr_petani',
    type: 'HARVEST_COMPLETED',
    title: `Panen Selesai: ${farm.name}`,
    message: `Hasil panen ${actualYieldKg.toLocaleString('id-ID')} kg (ROI ${actualRoi}%) telah diarsipkan. Klik untuk melihat histori & unduh laporan PDF.`,
    farm_id: farm.id,
    farm_name: farm.name,
    target_url: '/rencana?tab=histori',
    status: 'INFO',
    is_read: false
  });

  res.json({
    message: `Musim tanam "${farm.name}" berhasil diselesaikan dan masuk ke Histori Usahatani!`,
    farmland: updated
  });
});

// POST /farmlands/:farmId/collaborators
router.post('/:farmId/collaborators', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const collaborator = req.body;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const collabs = sanitizeFarmCollaborators(farm);
  const newC = { ...collaborator };
  if (!newC.id) {
    newC.id = `collab_${crypto.randomBytes(3).toString('hex')}`;
  }

  const ownerName = (farm.owner_name || getOwnerName(farm.user_id)).toLowerCase().trim();
  const farmUserId = (farm.user_id || '').toLowerCase().trim();
  const targetUserId = (newC.user_id || '').toLowerCase().trim();
  const targetName = (newC.name || '').toLowerCase().trim();
  const cleanTargetName = targetName.replace(/^@/, '');
  const targetUsername = (newC.username || '').toLowerCase().trim().replace(/^@/, '');

  // 1. Cek apakah pemilik lahan berusaha men-tag dirinya sendiri
  if (
    (targetUserId && (targetUserId === farmUserId || (isUserJoko(targetUserId) && isUserJoko(farmUserId)))) ||
    (targetName && (targetName === ownerName || cleanTargetName === ownerName || (isUserJoko(farmUserId) && targetName.includes('joko')))) ||
    (targetUsername && targetUsername === ownerName)
  ) {
    return res.status(400).json({ detail: "Pemilik lahan sudah otomatis terdaftar sebagai pengelola lahan. Satu akun hanya bisa tampil satu kali." });
  }

  // 2. Cek apakah pengguna/mitra ini sudah pernah ditag di lahan ini (satu akun hanya satu kali)
  const isDuplicate = collabs.some((c: any) => {
    const cUid = (c.user_id || '').toLowerCase().trim();
    const cName = (c.name || '').toLowerCase().trim();
    const cUname = (c.username || '').toLowerCase().trim().replace(/^@/, '');

    if (targetUserId && cUid && cUid === targetUserId) return true;
    if (cName && (cName === targetName || cName === cleanTargetName)) return true;
    if (cUname && (cUname === cleanTargetName || cUname === targetUsername || (targetUserId && cUname === targetUserId))) return true;
    if (targetUsername && (targetUsername === cName || targetUsername === cUname)) return true;
    return false;
  });

  if (isDuplicate) {
    return res.status(400).json({ detail: "Akun ini sudah terdaftar sebagai pengelola lahan. Satu akun hanya bisa tampil satu kali." });
  }

  // 3. Cek kapasitas porsi bagi hasil
  const currentTotal = collabs
    .filter((c: any) => c.status !== 'REJECTED')
    .reduce((acc: number, curr: any) => acc + (Number(curr.share_percentage) || 0), 0);
  const remaining = Math.max(0, 100 - currentTotal);
  if (Number(newC.share_percentage) > remaining) {
    return res.status(400).json({ detail: `Sisa porsi bagi hasil hanya ${remaining}%. Porsi yang diminta (${newC.share_percentage}%) melebihi kapasitas.` });
  }

  // Jika ada user_id yang ditag, default status adalah PENDING
  if (!newC.status) {
    newC.status = newC.user_id ? 'PENDING' : 'ACTIVE';
  }

  collabs.push(newC);
  const updated = db.update("farmlands", farmId, { 
    collaborators: collabs,
    owner_name: ownerName
  });

  // Buat notifikasi jika kolaborator ditag dari akun pengguna yang ada
  if (newC.user_id && newC.status === 'PENDING') {
    db.insert("notifications", {
      user_id: newC.user_id, // Penerima notifikasi
      type: 'COLLAB_INVITE',
      title: 'Undangan Kolaborasi Baru',
      message: `${ownerName} mengundang Anda untuk mengelola lahan "${farm.name}" (${farm.land_size_ha} Ha) dengan peran "${newC.role}" dan bagi hasil ${newC.share_percentage}%.`,
      from_user_id: farm.user_id,
      from_user_name: ownerName,
      to_user_id: newC.user_id,
      to_user_name: newC.name,
      farm_id: farm.id,
      farm_name: farm.name,
      collab_id: newC.id,
      share_percentage: newC.share_percentage,
      role: newC.role,
      status: 'PENDING',
      is_read: false
    });
  }

  res.json(updated);
});

// DELETE /farmlands/:farmId/collaborators/:collaboratorId
router.delete('/:farmId/collaborators/:collaboratorId', (req: Request, res: Response) => {
  const { farmId, collaboratorId } = req.params;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const collabs = (farm.collaborators || []).filter((c: any) => c.id !== collaboratorId);
  const updated = db.update("farmlands", farmId, { collaborators: collabs });
  res.json(updated);
});

// POST /farmlands/:farmId/expenses
router.post('/:farmId/expenses', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const payload = req.body;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const expenseItem = {
    id: `exp_${crypto.randomBytes(3).toString('hex')}`,
    farm_id: farmId,
    item_name: payload.item_name,
    amount: Number(payload.amount),
    category: payload.category,
    source: payload.source || "MARKETPLACE",
    order_ref_id: payload.order_ref_id || null,
    date: formatTimeIndo()
  };

  const expenses = farm.capital_expenses || [];
  expenses.unshift(expenseItem);
  const existingLogs = buildFallbackActivityLogs(farm);
  existingLogs.unshift(
    createActivityLog(
      'EXPENSE_ADDED',
      `Pengeluaran Modal: ${payload.item_name}`,
      `Rp ${Number(payload.amount).toLocaleString('id-ID')} • Kategori ${payload.category} (${payload.source || 'MARKETPLACE'})`,
      farm.owner_name || 'Petani'
    )
  );
  db.update("farmlands", farmId, { capital_expenses: expenses, activity_logs: existingLogs });

  const totalExpenses = expenses.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);

  res.json({
    message: `Biaya Rp ${Number(payload.amount).toLocaleString('id-ID')} berhasil dicatat ke Buku Modal ${farm.name}`,
    expense: expenseItem,
    farm_id: farmId,
    total_expenses: totalExpenses
  });
});

// PUT /farmlands/:farmId/phases/:stepNo
router.put('/:farmId/phases/:stepNo', (req: Request, res: Response) => {
  const { farmId, stepNo } = req.params;
  const { status, actual_cost } = req.body;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  let phases = farm.timeline_phases;
  if (!phases || !Array.isArray(phases) || phases.length === 0) {
    phases = getDefaultPhases(farm.land_size_ha || 0.8);
  }

  const stepNumber = Number(stepNo);
  const targetPhase = phases.find((p: any) => p.step_no === stepNumber);
  let phaseLabel = `Fase ${stepNumber}`;
  if (targetPhase) {
    phaseLabel = targetPhase.name || phaseLabel;
    if (status !== undefined) targetPhase.status = status;
    if (actual_cost !== undefined) targetPhase.actual_cost = Number(actual_cost);
  } else {
    phases.push({
      step_no: stepNumber,
      name: `Fase ${stepNumber}`,
      day_range: `HST`,
      duration_days: 15,
      status: status || 'BELUM',
      actual_cost: actual_cost ? Number(actual_cost) : 0,
      target_cost: 0
    });
  }

  const existingLogs = buildFallbackActivityLogs(farm);
  const statusText = status === 'SELESAI' ? 'Selesai' : status === 'SEDANG_BERJALAN' ? 'Sedang Berjalan' : 'Belum Mulai';
  existingLogs.unshift(
    createActivityLog(
      'PHASE_UPDATED',
      `Status ${phaseLabel}: ${statusText}`,
      `Tahapan budidaya diperbarui menjadi "${statusText}" pada ${farm.name}.`,
      farm.owner_name || 'Petani'
    )
  );

  const updated = db.update("farmlands", farmId, { timeline_phases: phases, activity_logs: existingLogs });
  res.json(updated);
});

// GET /farmlands/:farmId/expenses
router.get('/:farmId/expenses', (req: Request, res: Response) => {
  const { farmId } = req.params;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }
  res.json(farm.capital_expenses || []);
});

// DELETE /farmlands/:farmId/expenses/:expenseId
router.delete('/:farmId/expenses/:expenseId', (req: Request, res: Response) => {
  const { farmId, expenseId } = req.params;
  const farms = db.getCollection("farmlands");
  const farm = farms.find((f: any) => f.id === farmId);

  if (!farm) {
    return res.status(404).json({ detail: "Lahan tidak ditemukan" });
  }

  const targetExp = (farm.capital_expenses || []).find((e: any) => e.id === expenseId);
  const expenses = (farm.capital_expenses || []).filter((e: any) => e.id !== expenseId);
  const existingLogs = buildFallbackActivityLogs(farm);
  if (targetExp) {
    existingLogs.unshift(
      createActivityLog(
        'EXPENSE_DELETED',
        `Pengeluaran Dihapus: ${targetExp.item_name}`,
        `Nominal Rp ${(Number(targetExp.amount) || 0).toLocaleString('id-ID')} dihapus dari buku kas.`,
        farm.owner_name || 'Petani'
      )
    );
  }
  const updated = db.update("farmlands", farmId, { capital_expenses: expenses, activity_logs: existingLogs });
  res.json({ message: "Pengeluaran berhasil dihapus", farm: updated });
});

export default router;

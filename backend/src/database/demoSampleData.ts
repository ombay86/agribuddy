import { plannerService } from '../services/plannerService.js';

interface DemoAccountMeta {
  userId: string;
  name: string;
  location: string;
  lat: number;
  lon: number;
  commodity: string;
  farmName: string;
  completedFarmName: string;
  draftName: string;
  chatTopic: string;
  chatUserPrompt: string;
  chatAiReply: string;
}

const DEMO_ACCOUNTS: Record<string, DemoAccountMeta> = {
  usr_petani: {
    userId: 'usr_petani',
    name: 'Pak Joko',
    location: 'Desa Sukamaju, Jawa Timur',
    lat: -7.2504,
    lon: 112.7512,
    commodity: 'Padi Sawah Inpari 32',
    farmName: 'Sawah Blok Krajan (Padi Inpari 32)',
    completedFarmName: 'Sawah Blok Selatan — MT I 2026 (Selesai Panen)',
    draftName: 'Rencana Ekspansi Petak Utara (1.5 Ha)',
    chatTopic: 'Dosis Pemupukan Susulan I Padi Inpari 32',
    chatUserPrompt: 'Halo Agri AI, padi Inpari 32 saya umur 21 HST, daun agak menguning di ujung. Berapa dosis Urea dan NPK yang tepat?',
    chatAiReply:
      'Halo Pak Joko! Pada umur 21 HST (fase anakan aktif), ujung daun menguning umumnya menandakan kebutuhan Nitrogen atau awal serangan kresek.\n\n**Rekomendasi Pemupukan Susulan II (per Hektar):**\n- **Urea N-46:** 75–100 kg/Ha\n- **NPK Phonska 15-15-15:** 150 kg/Ha\n\n**Tips Lapangan:** Pastikan air sawah dalam kondisi *macak-macak* (1–2 cm) saat penaburan pupuk agar tidak larut terbawa aliran air. Bila curah hujan tinggi, kurangi Urea 15% untuk mencegah hawar daun bakteri.',
  },
  usr_traktor: {
    userId: 'usr_traktor',
    name: 'Mas Bambang',
    location: 'Desa Sukamaju Krajan',
    lat: -7.248,
    lon: 112.749,
    commodity: 'Padi Sawah Inpari 32',
    farmName: 'Sawah Garapan Blok Bengkel (0.9 Ha)',
    completedFarmName: 'Sawah Uji Rotavator — MT I 2026',
    draftName: 'Rencana Lahan Sewa Blok Barat (1.2 Ha)',
    chatTopic: 'Kedalaman Bajak Singkal & Waktu Rotavator Ideal',
    chatUserPrompt: 'Berapa kedalaman ideal bajak singkal dan jarak hari sebelum garu/rotavator agar gulma mati sempurna?',
    chatAiReply:
      'Halo Mas Bambang! Untuk olah tanah sawah optimal:\n\n1. **Bajak Singkal I:** Kedalaman ideal **20–25 cm** untuk membalik lapisan olah dan membenamkan jerami.\n2. **Masa Inkubasi Air:** Genangi petak selama **5–7 hari** setelah bajak I agar sisa jerami dan biji gulma terdekomposisi.\n3. **Garu / Rotavator:** Lakukan 2–3 hari sebelum tanam dengan kondisi lumpur merata sehingga akar bibit muda cepat mencengkeram tanah.',
  },
  usr_pengairan: {
    userId: 'usr_pengairan',
    name: 'Pak Slamet',
    location: 'Desa Sukamaju Blok Saluran',
    lat: -7.252,
    lon: 112.756,
    commodity: 'Padi Ciherang',
    farmName: 'Sawah Blok Saluran Irigasi (1.0 Ha)',
    completedFarmName: 'Sawah Pompanisasi — MT I 2026',
    draftName: 'Rencana Tanam Gadu Pompa Alkon (0.75 Ha)',
    chatTopic: 'Jadwal Irigasi Berselang (AWD) Hemat Solar Pompa',
    chatUserPrompt: 'Bagaimana teknik pengairan berselang (AWD) yang aman agar hemat bahan bakar pompa diesel tanpa menurunkan panen?',
    chatAiReply:
      'Halo Pak Slamet! Teknik **Alternate Wetting and Drying (AWD / Pengairan Berselang)** dapat menghemat air & solar pompa hingga **25–30%** tanpa menurunkan hasil:\n\n- **HST 1–15:** Pertahankan kondisi macak-macak (1–2 cm) agar bibit cepat pulih.\n- **HST 16–45 (Vegetatif):** Genangi 3–5 cm lalu biarkan surut alami hingga permukaan tanah lembap/retak rambut sebelum dipompa ulang.\n- **Fase Bunting & Berbunga (HST 50–75):** Wajib dijaga tergenang tipis 3–5 cm, jangan sampai kekeringan agar bulir terisi penuh.',
  },
  usr_cangkul: {
    userId: 'usr_cangkul',
    name: 'Mang Udin',
    location: 'Desa Sukamaju Girang',
    lat: -7.246,
    lon: 112.753,
    commodity: 'Padi Sawah Inpari 32',
    farmName: 'Sawah Petak Girang Legowo (0.8 Ha)',
    completedFarmName: 'Sawah Pematang Girang — MT I 2026',
    draftName: 'Rencana Garap Jajar Legowo 2:1 (1.0 Ha)',
    chatTopic: 'Jarak Tanam Jajar Legowo 2:1 & Jumlah Bibit per Rumpun',
    chatUserPrompt: 'Untuk sistem tanam Jajar Legowo 2:1, berapa jarak tanam dan jumlah batang bibit ideal per lubang tanam?',
    chatAiReply:
      'Halo Mang Udin! Standar **Jajar Legowo 2:1** anjuran Kementan untuk populasi optimal:\n\n- **Jarak Tanam:** 25 cm (antar baris) × 12,5 cm (dalam baris) × 50 cm (lorong kosong).\n- **Umur & Jumlah Bibit:** Gunakan bibit muda umur **15–18 HSS** sebanyak **1–2 batang per rumpun** dengan kedalaman tanam dangkal (± 2 cm).\n- **Keunggulan:** Meningkatkan jumlah populasi rumpun hingga 33%, sirkulasi udara lebih lancar, dan menekan serangan wereng.',
  },
  usr_distributor: {
    userId: 'usr_distributor',
    name: 'Ibu Ratna',
    location: 'Pasar Tradisional Sukamaju Kios B-04',
    lat: -7.251,
    lon: 112.75,
    commodity: 'Padi Sawah Inpari 32',
    farmName: 'Demplot Benih Bersertifikat Kios Subur (0.6 Ha)',
    completedFarmName: 'Demplot Varietas Inpari 32 — MT I 2026',
    draftName: 'Rencana Demplot Padi Ciherang (0.8 Ha)',
    chatTopic: 'Penyimpanan Benih Bersertifikat & Rekomendasi Pupuk Berimbang',
    chatUserPrompt: 'Bagaimana cara menyimpan stok benih padi di kios agar daya tumbuh tetap di atas 85% selama musim hujan?',
    chatAiReply:
      'Halo Ibu Ratna! Agar daya tumbuh benih bersertifikat tetap > 85% di gudang kios:\n\n1. **Gunakan Palet Kayu:** Jangan letakkan karung benih langsung di lantai semen untuk mencegah kelembapan naik.\n2. **Sirkulasi & Kelembapan:** Jaga ruangan tetap kering (RH < 60%) dan beri jarak minimal 30 cm dari dinding.\n3. **Sistem FIFO:** Distribusikan stok benih dengan tanggal uji lab lebih awal terlebih dahulu.',
  },
  usr_agen: {
    userId: 'usr_agen',
    name: 'Bpk. Hendra Jaya',
    location: 'Sentra Penggilingan Padi Km 3',
    lat: -7.257,
    lon: 112.76,
    commodity: 'Padi Ciherang',
    farmName: 'Sawah Mitra Penggilingan Blok Timur (1.5 Ha)',
    completedFarmName: 'Panen Raya Mitra Gilingan — MT I 2026',
    draftName: 'Rencana Kemitraan Gabah GKG (2.0 Ha)',
    chatTopic: 'Standar Kadar Air GKG SNI & Optimalisasi Rendemen Giling',
    chatUserPrompt: 'Berapa kadar air gabah paling ideal sebelum digiling agar rendemen beras tinggi dan minim butir patah?',
    chatAiReply:
      'Halo Bpk. Hendra! Untuk rendemen giling optimal (65–68% beras utuh):\n\n- **Kadar Air Standar SNI GKG:** **13,5% – 14,0%**.\n- **Penjemuran Bertahap:** Hindari pengeringan terlalu cepat di suhu tinggi (> 45°C) karena memicu retak rambut (*fissuring*) yang meningkatkan persentase menir/patah.\n- **Tempering:** Istirahatkan gabah 12–24 jam setelah penjemuran sebelum masuk mesin *husker* dan *polisher*.',
  },
};

export function buildDemoSamplesForUser(userId: string): Record<string, any[]> {
  const cleanId = userId === 'usr_001' ? 'usr_petani' : userId;
  const meta = DEMO_ACCOUNTS[cleanId];
  if (!meta) return {};

  // 1. Buat 2 histori perencanaan RAB lengkap (via plannerService agar semua 12 item RAB realistis)
  const rab1 = plannerService.calculatePlan({
    land_size_ha: 1.0,
    commodity: meta.commodity,
    soil_type: 'Lempung Berliat (Subur)',
    water_source: 'Irigasi Teknis Bendungan',
    location: meta.location,
    latitude: meta.lat,
    longitude: meta.lon,
    user_id: cleanId,
    ownership_type: 'MILIK_SENDIRI',
  });

  const rab2 = plannerService.calculatePlan({
    land_size_ha: 1.5,
    commodity: meta.commodity === 'Padi Ciherang' ? 'Padi Sawah Inpari 32' : 'Padi Ciherang',
    soil_type: 'Aluvial Sawah Teknis',
    water_source: 'Sumur Pompa Diesel / Bor',
    location: meta.location,
    latitude: meta.lat + 0.002,
    longitude: meta.lon + 0.002,
    user_id: cleanId,
    ownership_type: 'SEWA',
    rental_cost: 3500000,
  });

  const farmPlanHistory = [
    {
      ...rab1,
      id: `rab_demo_${cleanId}_1`,
      plan_name: `Proposal RAB ${meta.commodity} (1.0 Ha — Milik Sendiri)`,
      ownership_type: 'MILIK_SENDIRI',
      rental_cost: 0,
      created_at: '2026-10-12T08:30:00.000Z',
    },
    {
      ...rab2,
      id: `rab_demo_${cleanId}_2`,
      plan_name: `Simulasi Ekspansi Sewa Lahan (1.5 Ha)`,
      ownership_type: 'SEWA',
      rental_cost: 3500000,
      created_at: '2026-11-05T10:15:00.000Z',
    },
  ];

  // 2. Data Lahan Sampel (untuk akun selain usr_petani yg sudah punya seed lengkap, atau sebagai pelengkap)
  const farmlands: any[] = [];
  if (cleanId !== 'usr_petani') {
    const activeFarmId = `farm_demo_${cleanId}_active`;
    const histFarmId = `farm_demo_${cleanId}_hist`;
    const draftFarmId = `farm_demo_${cleanId}_draft`;

    farmlands.push(
      {
        id: activeFarmId,
        name: meta.farmName,
        status: 'ACTIVE',
        user_id: cleanId,
        owner_name: meta.name,
        land_size_ha: 1.0,
        ownership_type: 'MILIK_SENDIRI',
        rental_cost: 0,
        commodity: meta.commodity,
        soil_type: 'Lempung Berliat (Subur)',
        water_source: 'Irigasi Teknis Bendungan',
        location: meta.location,
        latitude: meta.lat,
        longitude: meta.lon,
        total_budget: rab1.financial_summary.total_budget,
        budget_items: rab1.budget_items,
        financial_summary: rab1.financial_summary,
        planting_date: '2026-10-15',
        target_harvest_date: '2027-01-28',
        collaborators: [
          {
            id: `collab_demo_${cleanId}`,
            name: cleanId === 'usr_cangkul' ? 'Pak Joko' : 'Mang Udin',
            role: 'Mitra Penggarap Lapangan',
            phone: '087811223344',
            share_percentage: 25,
            status: 'ACTIVE',
          },
        ],
        timeline_phases: [
          { step_no: 1, name: 'Fase 1: Olah Tanah & Bajak Garu', day_range: 'H-14 s/d H-1', duration_days: 14, status: 'SELESAI', allocated_budget: 1700000, actual_cost: 1650000 },
          { step_no: 2, name: 'Fase 2: Tanam Padi & Persemaian', day_range: 'HST 1 - 15', duration_days: 15, status: 'SELESAI', allocated_budget: 1775000, actual_cost: 1700000 },
          { step_no: 3, name: 'Fase 3: Pemupukan & Perawatan Vegetatif', day_range: 'HST 16 - 45', duration_days: 30, status: 'SEDANG_BERJALAN', allocated_budget: 1990000, actual_cost: 950000 },
          { step_no: 4, name: 'Fase 4: Proteksi Hama & Generatif', day_range: 'HST 46 - 80', duration_days: 35, status: 'BELUM', allocated_budget: 1023750, actual_cost: 0 },
          { step_no: 5, name: 'Fase 5: Pengeringan & Panen Raya', day_range: 'HST 81 - 115', duration_days: 35, status: 'BELUM', allocated_budget: 2150000, actual_cost: 0 },
        ],
        capital_expenses: [
          { id: `exp_demo_${cleanId}_3`, farm_id: activeFarmId, item_name: 'Pupuk Urea & NPK Phonska Susulan I', amount: 950000, category: 'PUPUK_NUTRISI', source: 'MARKETPLACE', date: '05 Nov 2026, 09:00 WIB' },
          { id: `exp_demo_${cleanId}_2`, farm_id: activeFarmId, item_name: 'Benih Bersertifikat & Upah Regu Tanam', amount: 1700000, category: 'BENIH_BIBIT', source: 'MANUAL', date: '16 Okt 2026, 08:15 WIB' },
          { id: `exp_demo_${cleanId}_1`, farm_id: activeFarmId, item_name: 'Olah Tanah Traktor & Perbaikan Galengan', amount: 1650000, category: 'OLAH_TANAH', source: 'MARKETPLACE', date: '10 Okt 2026, 07:30 WIB' },
        ],
        activity_logs: [
          { id: `log_d_${cleanId}_3`, type: 'EXPENSE_ADDED', title: 'Pengeluaran Modal: Pupuk Urea & NPK Phonska Susulan I', detail: 'Rp 950.000 • Kategori PUPUK_NUTRISI (MARKETPLACE)', actor: meta.name, timestamp: '05 Nov 2026, 09:00 WIB', iso_time: '2026-11-05T02:00:00.000Z' },
          { id: `log_d_${cleanId}_2`, type: 'PHASE_UPDATED', title: 'Status Fase 3: Pemupukan & Perawatan Vegetatif: Sedang Berjalan', detail: `Tahapan budidaya diperbarui menjadi Sedang Berjalan pada ${meta.farmName}.`, actor: meta.name, timestamp: '01 Nov 2026, 08:00 WIB', iso_time: '2026-11-01T01:00:00.000Z' },
          { id: `log_d_${cleanId}_1`, type: 'CREATED', title: 'Petak Lahan Mulai Digarap', detail: `${meta.farmName} (1.0 Ha • ${meta.commodity})`, actor: meta.name, timestamp: '10 Okt 2026, 07:30 WIB', iso_time: '2026-10-10T00:30:00.000Z' },
        ],
        created_at: '2026-10-10T00:30:00.000Z',
      },
      {
        id: histFarmId,
        name: meta.completedFarmName,
        status: 'COMPLETED',
        user_id: cleanId,
        owner_name: meta.name,
        land_size_ha: 1.0,
        ownership_type: 'MILIK_SENDIRI',
        rental_cost: 0,
        commodity: meta.commodity,
        soil_type: 'Lempung Berliat (Subur)',
        water_source: 'Irigasi Teknis Bendungan',
        location: meta.location,
        latitude: meta.lat,
        longitude: meta.lon,
        total_budget: 8638750,
        planting_date: '2026-04-05',
        target_harvest_date: '2026-07-20',
        completed_at: '2026-07-22T15:00:00.000Z',
        collaborators: [],
        timeline_phases: [
          { step_no: 1, name: 'Fase 1: Olah Tanah & Bajak Garu', day_range: 'H-14 s/d H-1', duration_days: 14, status: 'SELESAI', allocated_budget: 1700000, actual_cost: 1620000 },
          { step_no: 2, name: 'Fase 2: Tanam Padi & Persemaian', day_range: 'HST 1 - 15', duration_days: 15, status: 'SELESAI', allocated_budget: 1775000, actual_cost: 1710000 },
          { step_no: 3, name: 'Fase 3: Pemupukan & Perawatan Vegetatif', day_range: 'HST 16 - 45', duration_days: 30, status: 'SELESAI', allocated_budget: 1990000, actual_cost: 1880000 },
          { step_no: 4, name: 'Fase 4: Proteksi Hama & Generatif', day_range: 'HST 46 - 80', duration_days: 35, status: 'SELESAI', allocated_budget: 1023750, actual_cost: 950000 },
          { step_no: 5, name: 'Fase 5: Pengeringan & Panen Raya', day_range: 'HST 81 - 115', duration_days: 35, status: 'SELESAI', allocated_budget: 2150000, actual_cost: 2040000 },
        ],
        capital_expenses: [
          { id: `exp_h_${cleanId}_3`, farm_id: histFarmId, item_name: 'Panen Raya, Perontokan & Angkut Gabah', amount: 2040000, category: 'LAINNYA', source: 'MANUAL', date: '20 Jul 2026, 15:00 WIB' },
          { id: `exp_h_${cleanId}_2`, farm_id: histFarmId, item_name: 'Pemupukan & Proteksi Hama Lengkap', amount: 2830000, category: 'PUPUK_NUTRISI', source: 'MARKETPLACE', date: '15 Mei 2026, 10:00 WIB' },
          { id: `exp_h_${cleanId}_1`, farm_id: histFarmId, item_name: 'Olah Tanah, Benih & Tanam Legowo', amount: 3330000, category: 'OLAH_TANAH', source: 'MANUAL', date: '06 Apr 2026, 08:30 WIB' },
        ],
        harvest_summary: {
          actual_yield_kg: 6300,
          actual_selling_price_per_kg: 6850,
          actual_revenue: 43155000,
          planned_budget: 8638750,
          actual_total_cost: 8200000,
          budget_variance: 438750,
          hpp_per_kg: 1302,
          actual_net_profit: 34955000,
          actual_roi_percentage: 426.3,
          harvest_date: '2026-07-20',
          completed_at: '2026-07-22T15:00:00.000Z',
          notes: `Panen perdana ${meta.name} mutu GKP baik, terserap mitra penggilingan desa.`,
        },
        activity_logs: [
          { id: `log_h_${cleanId}_2`, type: 'COMPLETED', title: 'Siklus Panen Selesai & Diarsipkan ke Histori', detail: 'Panen riil 6.300 kg @ Rp 6.850/kg • Laba Bersih Rp 34.955.000 (ROI 426.3%).', actor: meta.name, timestamp: '22 Jul 2026, 15:00 WIB', iso_time: '2026-07-22T08:00:00.000Z' },
          { id: `log_h_${cleanId}_1`, type: 'CREATED', title: 'Petak Lahan Mulai Digarap', detail: `${meta.completedFarmName} (1.0 Ha • ${meta.commodity})`, actor: meta.name, timestamp: '05 Apr 2026, 08:00 WIB', iso_time: '2026-04-05T01:00:00.000Z' },
        ],
        created_at: '2026-04-05T01:00:00.000Z',
      },
      {
        id: draftFarmId,
        name: meta.draftName,
        status: 'DRAFT',
        user_id: cleanId,
        owner_name: meta.name,
        land_size_ha: 1.2,
        ownership_type: 'SEWA',
        rental_cost: 3500000,
        commodity: meta.commodity,
        soil_type: 'Aluvial Sawah Teknis',
        water_source: 'Irigasi Teknis Bendungan',
        location: meta.location,
        latitude: meta.lat,
        longitude: meta.lon,
        total_budget: rab2.financial_summary.total_budget,
        budget_items: rab2.budget_items,
        financial_summary: rab2.financial_summary,
        collaborators: [],
        capital_expenses: [],
        activity_logs: [
          { id: `log_dr_${cleanId}`, type: 'CREATED', title: 'Draft Rencana RAB Disimpan', detail: `${meta.draftName} siap diajukan atau mulai digarap.`, actor: meta.name, timestamp: '10 Nov 2026, 09:00 WIB', iso_time: '2026-11-10T02:00:00.000Z' },
        ],
        created_at: '2026-11-10T02:00:00.000Z',
      }
    );
  } else {
    // Tambahkan 1 draft rencana sampel untuk Pak Joko juga
    farmlands.push({
      id: 'farm_demo_joko_draft',
      name: meta.draftName,
      status: 'DRAFT',
      user_id: 'usr_petani',
      owner_name: 'Pak Joko',
      land_size_ha: 1.5,
      ownership_type: 'SEWA',
      rental_cost: 3500000,
      commodity: 'Padi Ciherang',
      soil_type: 'Aluvial Sawah Teknis',
      water_source: 'Sumur Pompa Diesel / Bor',
      location: 'Desa Sukamaju Blok Utara',
      latitude: -7.247,
      longitude: 112.752,
      total_budget: rab2.financial_summary.total_budget,
      budget_items: rab2.budget_items,
      financial_summary: rab2.financial_summary,
      collaborators: [],
      capital_expenses: [],
      activity_logs: [
        { id: 'log_dr_joko', type: 'CREATED', title: 'Draft Rencana RAB Disimpan', detail: `${meta.draftName} (1.5 Ha • Padi Ciherang)`, actor: 'Pak Joko', timestamp: '12 Nov 2026, 09:30 WIB', iso_time: '2026-11-12T02:30:00.000Z' },
      ],
      created_at: '2026-11-12T02:30:00.000Z',
    });
  }

  // 3. Inventaris Saprotan (untuk akun selain usr_petani yg sudah punya 3 item di seedData)
  const inventory =
    cleanId === 'usr_petani'
      ? []
      : [
          {
            id: `inv_demo_${cleanId}_1`,
            user_id: cleanId,
            name: 'Pupuk Urea N-46 Subsidi',
            type: 'PUPUK',
            quantity: 4,
            unit: 'Karung (50kg)',
            min_threshold: 2,
            notes: 'Stok pemupukan susulan I & II',
            pending_orders: [],
          },
          {
            id: `inv_demo_${cleanId}_2`,
            user_id: cleanId,
            name: 'Pupuk NPK Phonska 15-15-15',
            type: 'PUPUK',
            quantity: 1,
            unit: 'Karung (50kg)',
            min_threshold: 2,
            notes: 'Stok menipis, segera pesan ke Kios KPL',
            pending_orders: [],
          },
          {
            id: `inv_demo_${cleanId}_3`,
            user_id: cleanId,
            name: `Benih ${meta.commodity}`,
            type: 'BIBIT',
            quantity: 5,
            unit: 'Kantong (5kg)',
            min_threshold: 2,
            notes: 'Benih bersertifikat daya tumbuh > 90%',
            pending_orders: [],
          },
        ];

  // 4. Lumbung Panen (untuk akun selain usr_petani yg sudah punya 2 item di seedData)
  const harvests =
    cleanId === 'usr_petani'
      ? []
      : [
          {
            id: `hrv_demo_${cleanId}_1`,
            user_id: cleanId,
            commodity: `Gabah Kering Panen (GKP) — ${meta.commodity}`,
            total_weight_kg: 3200,
            harvest_date: '2026-07-20',
            status: 'TERSIMPAN',
            notes: `Hasil panen ${meta.completedFarmName}, siap digiling/dijual`,
          },
          {
            id: `hrv_demo_${cleanId}_2`,
            user_id: cleanId,
            commodity: 'Gabah Kering Giling (GKG)',
            total_weight_kg: 1450,
            harvest_date: '2026-06-15',
            status: 'TERJUAL_SEBAGIAN',
            notes: 'Terjual 600 kg ke mitra penggilingan desa',
          },
        ];

  // 5. Riwayat Obrolan Agri AI (untuk semua akun dummy agar ada history chat!)
  const aiChatSessions =
    cleanId === 'usr_petani'
      ? []
      : [
          {
            id: `chat_demo_${cleanId}_1`,
            user_id: cleanId,
            title: meta.chatTopic,
            created_at: '2026-11-10T08:00:00.000Z',
            updated_at: '2026-11-10T08:02:00.000Z',
            messages: [
              {
                id: `msg_d_${cleanId}_1`,
                role: 'user',
                content: meta.chatUserPrompt,
                timestamp: '2026-11-10T08:00:00.000Z',
              },
              {
                id: `msg_d_${cleanId}_2`,
                role: 'model',
                content: meta.chatAiReply,
                timestamp: '2026-11-10T08:01:30.000Z',
              },
            ],
          },
        ];

  // 6. Notifikasi Sampel (terutama untuk akun yg sebelumnya kosong notifikasi)
  const notifications = [
    {
      id: `notif_demo_${cleanId}_hist`,
      user_id: cleanId,
      type: 'HARVEST_COMPLETED',
      title: `Laporan Panen Siap Diunduh: ${meta.completedFarmName}`,
      message: 'Rekap hasil panen MT I 2026 beserta dokumen PDF untuk pengajuan pendanaan/KUR sudah tersedia di menu Histori & Laporan.',
      target_url: '/rencana?tab=histori',
      status: 'INFO',
      is_read: false,
      created_at: '2026-11-18T09:00:00.000Z',
    },
  ];

  return {
    farm_plan_history: farmPlanHistory,
    farmlands,
    inventory,
    harvests,
    ai_chat_sessions: aiChatSessions,
    notifications,
  };
}

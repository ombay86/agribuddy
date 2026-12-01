import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FarmPlan, Farmland, FarmPlanHistoryItem, InventoryItem, HarvestItem } from '@/services/api';

const BRAND_GREEN: [number, number, number] = [50, 77, 29]; // #324d1d
const BRAND_LIME: [number, number, number] = [153, 195, 12]; // #99c30c
const SOFT_CREAM: [number, number, number] = [255, 248, 232];
const SLATE_DARK: [number, number, number] = [30, 41, 59];
const SLATE_MUTED: [number, number, number] = [100, 116, 139];

export interface ReportFarmerIdentity {
  name: string;
  username?: string;
  location?: string;
  phone?: string;
}

function formatRp(val: number | undefined | null): string {
  const num = Number(val) || 0;
  return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
}

function formatDateIndo(isoOrDate?: string): string {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (isNaN(d.getTime())) return isoOrDate || '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function sanitizeFilename(name: string): string {
  return (name || 'dokumen')
    .replace(/[^a-zA-Z0-9_\-\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

function addDocumentHeader(
  doc: jsPDF,
  docTypeLabel: string,
  title: string,
  docNumber: string
): number {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top banner
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(0, 0, pageWidth, 32, 'F');

  // Lime accent bar
  doc.setFillColor(...BRAND_LIME);
  doc.rect(0, 32, pageWidth, 2, 'F');

  // Brand title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('AgriBuddy — Smart Farming DSS', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 240, 203);
  doc.text(docTypeLabel.toUpperCase(), 14, 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(title, 14, 27);

  // Right metadata
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 240, 203);
  doc.text(`No. Dokumen: ${docNumber}`, pageWidth - 14, 13, { align: 'right' });
  doc.text(`Tanggal Cetak: ${formatDateIndo()}`, pageWidth - 14, 19, { align: 'right' });
  doc.text('Berkas Pendukung Akses Pendanaan / KUR', pageWidth - 14, 25, { align: 'right' });

  return 42;
}

function addFootersToAllPages(doc: jsPDF) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(
      'Dihasilkan oleh AgriBuddy Smart Farming DSS • Dokumen resmi pendukung pengajuan pembiayaan/KUR pertanian.',
      14,
      pageHeight - 10
    );
    doc.setFont('helvetica', 'bold');
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
  }
}

function addSignatureBlock(doc: jsPDF, startY: number, farmerName: string, location: string): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = startY;

  if (y + 42 > pageHeight - 18) {
    doc.addPage();
    y = 22;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text(`${location || 'Indonesia'}, ${formatDateIndo()}`, pageWidth - 14, y, { align: 'right' });
  y += 7;

  const col1 = 14 + 28;
  const col2 = pageWidth / 2;
  const col3 = pageWidth - 14 - 28;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Petani Pemohon,', col1, y, { align: 'center' });
  doc.text('Mengetahui, Ketua Poktan', col2, y, { align: 'center' });
  doc.text('Verifikator Pendanaan / Bank,', col3, y, { align: 'center' });

  y += 22;
  doc.setDrawColor(148, 163, 184);
  doc.line(col1 - 24, y, col1 + 24, y);
  doc.line(col2 - 24, y, col2 + 24, y);
  doc.line(col3 - 24, y, col3 + 24, y);

  y += 4.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(farmerName || 'Pemohon', col1, y, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.text('( ..................................... )', col2, y, { align: 'center' });
  doc.text('( ..................................... )', col3, y, { align: 'center' });

  return y + 6;
}

function triggerCsvDownload(filename: string, rows: (string | number | null | undefined)[][]) {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => {
          const str = cell === null || cell === undefined ? '' : String(cell);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(',')
    )
    .join('\r\n');

  // UTF-8 BOM agar Microsoft Excel langsung membaca karakter & pemisah dengan benar
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 1. PROPOSAL PERENCANAAN & RAB USAHATANI (PDF & CSV)
// ============================================================================
export function downloadRabPlanPdf(
  plan: FarmPlan | FarmPlanHistoryItem,
  planName: string,
  farmer: ReportFarmerIdentity,
  ownershipType?: string
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const docNo = `RAB-${(plan.plan_id || Date.now().toString(36)).toUpperCase().slice(-8)}`;

  let y = addDocumentHeader(
    doc,
    'Proposal Perencanaan & Rencana Anggaran Biaya (RAB)',
    planName || `Perencanaan Usahatani ${plan.commodity}`,
    docNo
  );

  // Section 1: Identitas Pemohon & Spesifikasi Lahan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('1. IDENTITAS PEMOHON & SPESIFIKASI LAHAN', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: SOFT_CREAM, cellWidth: 42 },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', fillColor: SOFT_CREAM, cellWidth: 42 },
      3: { cellWidth: 48 },
    },
    body: [
      ['Nama Petani', farmer.name || '-', 'Komoditas', plan.commodity || '-'],
      ['Lokasi / Desa', plan.location || farmer.location || '-', 'Luas Lahan', `${plan.land_size_ha} Ha (${(plan.land_size_ha * 10000).toLocaleString('id-ID')} m2)`],
      ['Kontak / WA', farmer.phone || '-', 'Komponen Lahan', 'Termasuk Nilai Sewa Lahan'],
      ['Jenis Tanah', plan.soil_type || '-', 'Sumber Air', plan.water_source || '-'],
      ['Koordinat GPS', plan.coordinates_label || `${plan.latitude ?? '-'}, ${plan.longitude ?? '-'}`, 'Musim / Cuaca', `${plan.weather_condition?.season || '-'} (${plan.weather_condition?.temp_celsius ?? '-'}°C)`],
    ],
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 2: Ringkasan Kelayakan Finansial (KPI Boxes)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('2. RINGKASAN PROYEKSI KELAYAKAN FINANSIAL', 14, y);
  y += 4;

  const fs = plan.financial_summary;
  const boxW = (pageWidth - 28 - 9) / 4;
  const kpis = [
    { label: 'TOTAL PLAFON RAB', value: formatRp(fs.total_budget), sub: `HPP: ${formatRp(fs.hpp_per_kg)}/kg` },
    { label: 'ESTIMASI PANEN', value: `${(fs.projected_yield_kg || 0).toLocaleString('id-ID')} kg`, sub: `Harga: ${formatRp(fs.projected_selling_price_per_kg)}/kg` },
    { label: 'PROYEKSI OMZET', value: formatRp(fs.projected_revenue), sub: 'Pendapatan Bruto' },
    { label: 'LABA BERSIH & ROI', value: formatRp(fs.projected_net_profit), sub: `Est. ROI: +${fs.roi_percentage}%` },
  ];

  kpis.forEach((k, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(...SOFT_CREAM);
    doc.setDrawColor(...BRAND_LIME);
    doc.roundedRect(x, y, boxW, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(k.label, x + 2.5, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...BRAND_GREEN);
    doc.text(k.value, x + 2.5, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...SLATE_DARK);
    doc.text(k.sub, x + 2.5, y + 17.5);
  });

  y += 27;

  // Section 3: Tabel Rincian Item RAB
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(`3. RINCIAN RENCANA ANGGARAN BIAYA (${plan.budget_items?.length || 0} KOMPONEN)`, 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 7.8, cellPadding: 2.2, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: SOFT_CREAM, textColor: BRAND_GREEN, fontStyle: 'bold' },
    head: [['No', 'Fase', 'Uraian Kebutuhan Biaya', 'Volume', 'Harga Satuan', 'Total Biaya']],
    body: (plan.budget_items || []).map((item, idx) => [
      idx + 1,
      item.phase,
      `${item.name}\nMitra: ${item.recommended_provider}`,
      `${item.quantity} ${item.unit}`,
      formatRp(item.unit_price),
      formatRp(item.total_price),
    ]),
    foot: [['', '', 'TOTAL KEBUTUHAN MODAL (PLAFON RAB)', '', '', formatRp(fs.total_budget)]],
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 30 },
      2: { cellWidth: 67 },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 26, halign: 'right' },
      5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 4: Jadwal 5 Fase Budidaya
  if (plan.timeline_phases && plan.timeline_phases.length > 0) {
    if (y + 35 > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_GREEN);
    doc.text('4. RENCANA JADWAL & ALOKASI ANGGARAN PER FASE BUDIDAYA', 14, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.2, textColor: SLATE_DARK },
      headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Fase', 'Nama Tahapan Budidaya', 'Rentang Waktu', 'Durasi', 'Alokasi RAB']],
      body: plan.timeline_phases.map((p) => [
        `Fase ${p.step_no}`,
        p.name,
        p.day_range,
        `${p.duration_days} Hari`,
        formatRp(p.allocated_budget),
      ]),
      columnStyles: {
        0: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 74 },
        2: { cellWidth: 34 },
        3: { cellWidth: 22, halign: 'center' },
        4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
      },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // Rekomendasi Agroklimat
  if (plan.weather_condition?.note) {
    if (y + 20 > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(...SOFT_CREAM);
    doc.setDrawColor(...BRAND_LIME);
    doc.roundedRect(14, y, pageWidth - 28, 16, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...BRAND_GREEN);
    doc.text('Catatan Analisis Cuaca & Agronomi AI:', 17, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_DARK);
    const wrapped = doc.splitTextToSize(plan.weather_condition.note, pageWidth - 36);
    doc.text(wrapped, 17, y + 10.5);
    y += 22;
  }

  addSignatureBlock(doc, y, farmer.name, plan.location || farmer.location || '');
  addFootersToAllPages(doc);

  const fileName = `Proposal_RAB_${sanitizeFilename(planName || plan.commodity)}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

export function downloadRabPlanCsv(
  plan: FarmPlan | FarmPlanHistoryItem,
  planName: string,
  farmer: ReportFarmerIdentity
) {
  const fs = plan.financial_summary;
  const rows: (string | number | null | undefined)[][] = [
    ['PROPOSAL PERENCANAAN & RENCANA ANGGARAN BIAYA (RAB) USAHATANI — AGRIBUDDY'],
    ['Nama Rencana', planName || plan.commodity, 'Tanggal Cetak', formatDateIndo()],
    ['Nama Petani', farmer.name, 'Lokasi', plan.location],
    ['Komoditas', plan.commodity, 'Luas Lahan (Ha)', plan.land_size_ha],
    ['Jenis Tanah', plan.soil_type, 'Sumber Air', plan.water_source],
    [],
    ['RINGKASAN KELAYAKAN FINANSIAL'],
    ['Total Plafon RAB (Rp)', fs.total_budget, 'HPP per Kg (Rp)', fs.hpp_per_kg],
    ['Estimasi Panen (Kg)', fs.projected_yield_kg, 'Harga Jual Referensi (Rp/Kg)', fs.projected_selling_price_per_kg],
    ['Proyeksi Omzet Bruto (Rp)', fs.projected_revenue, 'Proyeksi Laba Bersih (Rp)', fs.projected_net_profit],
    ['Estimasi ROI (%)', fs.roi_percentage],
    [],
    ['RINCIAN ITEM ANGGARAN BIAYA (RAB)'],
    ['No', 'Fase', 'Kategori', 'Uraian Biaya', 'Volume', 'Satuan', 'Harga Satuan (Rp)', 'Total Biaya (Rp)', 'Rekomendasi Mitra', 'Catatan'],
    ...(plan.budget_items || []).map((item, idx) => [
      idx + 1,
      item.phase,
      item.category,
      item.name,
      item.quantity,
      item.unit,
      item.unit_price,
      item.total_price,
      item.recommended_provider,
      item.notes,
    ]),
    ['', '', '', 'TOTAL PLAFON RAB', '', '', '', fs.total_budget, '', ''],
  ];

  const fileName = `RAB_${sanitizeFilename(planName || plan.commodity)}_${new Date().toISOString().split('T')[0]}.csv`;
  triggerCsvDownload(fileName, rows);
}

// ============================================================================
// 2. LAPORAN HASIL PENGOLAHAN & REALISASI MODAL USAHATANI (PDF & CSV)
// ============================================================================
export function downloadFarmResultPdf(
  farm: Farmland,
  farmer: ReportFarmerIdentity,
  associatedPlan?: FarmPlan | null
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const isCompleted = farm.status === 'COMPLETED';
  const docNo = `LHP-${(farm.id || Date.now().toString(36)).toUpperCase().slice(-8)}`;

  let y = addDocumentHeader(
    doc,
    isCompleted
      ? 'Laporan Akhir Hasil Panen & Pertanggungjawaban Modal Usahatani'
      : 'Laporan Progres Pengolahan & Realisasi Arus Kas Usahatani',
    farm.name,
    docNo
  );

  const plannedBudget =
    farm.harvest_summary?.planned_budget ||
    farm.total_budget ||
    associatedPlan?.financial_summary?.total_budget ||
    Math.round((farm.land_size_ha || 1) * 6400000);

  const expenses = farm.capital_expenses || [];
  const totalSpent =
    farm.harvest_summary?.actual_total_cost ||
    expenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

  const variance = plannedBudget - totalSpent;
  const absorptionPct = plannedBudget > 0 ? Math.round((totalSpent / plannedBudget) * 1000) / 10 : 0;
  const phases = farm.timeline_phases || [];
  const completedPhases = phases.filter((p) => p.status === 'SELESAI').length;

  // Section 1: Identitas Petak Lahan & Pengelola
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('1. IDENTITAS PETAK LAHAN & STATUS PENGOLAHAN', 14, y);
  y += 3;

  const collabNames =
    farm.collaborators && farm.collaborators.length > 0
      ? farm.collaborators.map((c) => `${c.name} (${c.role}, ${c.share_percentage}%)`).join('; ')
      : 'Dikelola Mandiri (100% Pemilik)';

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.3, cellPadding: 2.3, textColor: SLATE_DARK },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: SOFT_CREAM, cellWidth: 40 },
      1: { cellWidth: 52 },
      2: { fontStyle: 'bold', fillColor: SOFT_CREAM, cellWidth: 40 },
      3: { cellWidth: 50 },
    },
    body: [
      ['Nama Petak Lahan', farm.name, 'Status Siklus', isCompleted ? 'SELESAI PANEN (ARSIP)' : 'SEDANG BERJALAN (AKTIF)'],
      ['Pemilik / Petani', farm.owner_name || farmer.name || '-', 'Komoditas', farm.commodity || '-'],
      ['Lokasi Petak', farm.location || '-', 'Luas Lahan', `${farm.land_size_ha} Ha (${(farm.land_size_ha * 10000).toLocaleString('id-ID')} m2)`],
      ['Tanggal Tanam', farm.planting_date || '-', 'Tanggal Panen / Target', farm.harvest_summary?.harvest_date || farm.target_harvest_date || '-'],
      ['Progres Fase', `${completedPhases} dari ${phases.length || 5} Fase Selesai`, 'Mitra / Bagi Hasil', collabNames],
    ],
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 2: Ringkasan Neraca Modal & Hasil Panen
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(
    isCompleted
      ? '2. REALISASI MODAL & KINERJA HASIL PANEN AKTUAL'
      : '2. RINGKASAN NERACA REALISASI MODAL VS PLAFON RAB',
    14,
    y
  );
  y += 4;

  const boxW = (pageWidth - 28 - 9) / 4;
  const kpis = isCompleted && farm.harvest_summary
    ? [
        { label: 'PLAFON RAB VS AKTUAL', value: formatRp(totalSpent), sub: `RAB: ${formatRp(plannedBudget)} (${absorptionPct}%)` },
        { label: 'HASIL PANEN RIIL', value: `${farm.harvest_summary.actual_yield_kg.toLocaleString('id-ID')} kg`, sub: `Harga: ${formatRp(farm.harvest_summary.actual_selling_price_per_kg)}/kg` },
        { label: 'OMZET AKTUAL', value: formatRp(farm.harvest_summary.actual_revenue), sub: `HPP Riil: ${formatRp(farm.harvest_summary.hpp_per_kg)}/kg` },
        { label: 'LABA BERSIH & ROI', value: formatRp(farm.harvest_summary.actual_net_profit), sub: `ROI Aktual: ${farm.harvest_summary.actual_roi_percentage}%` },
      ]
    : [
        { label: 'PLAFON RAB RENCANA', value: formatRp(plannedBudget), sub: `Dasar ${farm.land_size_ha} Ha` },
        { label: 'REALISASI TERPAKAI', value: formatRp(totalSpent), sub: `${expenses.length} Transaksi tercatat` },
        { label: variance >= 0 ? 'SISA ANGGARAN' : 'SELISIH OVER-BUDGET', value: formatRp(Math.abs(variance)), sub: `Serapan: ${absorptionPct}%` },
        { label: 'PROGRES BUDIDAYA', value: `${Math.round((completedPhases / Math.max(1, phases.length)) * 100)}%`, sub: `${completedPhases}/5 Fase Selesai` },
      ];

  kpis.forEach((k, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(...SOFT_CREAM);
    doc.setDrawColor(...BRAND_LIME);
    doc.roundedRect(x, y, boxW, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(k.label, x + 2.5, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...BRAND_GREEN);
    doc.text(k.value, x + 2.5, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_DARK);
    doc.text(k.sub, x + 2.5, y + 17.5);
  });

  y += 27;

  // Section 3: Perbandingan Realisasi per Fase Budidaya
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('3. EVALUASI REALISASI ANGGARAN & PROGRES PER FASE BUDIDAYA', 14, y);
  y += 3;

  const mapExpenseToPhase = (stepNo: number) => {
    switch (stepNo) {
      case 1:
        return expenses.filter((e) => e.category === 'OLAH_TANAH');
      case 2:
        return expenses.filter(
          (e) =>
            e.category === 'BENIH_BIBIT' ||
            (e.category === 'TENAGA_KERJA' && e.item_name.toLowerCase().includes('tanam'))
        );
      case 3:
        return expenses.filter((e) => e.category === 'PUPUK_NUTRISI' || e.category === 'PENGAIRAN');
      case 4:
        return expenses.filter((e) => e.category === 'OBAT_HAMA' || e.category === 'PESTISIDA');
      case 5:
        return expenses.filter((e) => e.category === 'LAINNYA' || e.category === 'PANEN');
      default:
        return [];
    }
  };

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 7.8, cellPadding: 2.2, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Fase', 'Tahapan Budidaya', 'Status', 'Plafon RAB', 'Realisasi Aktual', 'Selisih']],
    body: phases.map((p) => {
      const alloc = Number(p.allocated_budget ?? (p as any).target_cost ?? 0);
      const sumExp = mapExpenseToPhase(p.step_no).reduce((a, b) => a + (Number(b.amount) || 0), 0);
      const actual = sumExp > 0 ? sumExp : Number(p.actual_cost) || 0;
      const diff = alloc - actual;
      const stLabel = p.status === 'SELESAI' ? 'Selesai' : p.status === 'SEDANG_BERJALAN' ? 'Berjalan' : 'Belum';
      return [
        `Fase ${p.step_no}`,
        `${p.name}\n(${p.day_range})`,
        stLabel,
        formatRp(alloc),
        formatRp(actual),
        `${diff >= 0 ? '+' : '-'}${formatRp(Math.abs(diff))}`,
      ];
    }),
    columnStyles: {
      0: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 64 },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 26, halign: 'right' },
      4: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 26, halign: 'right' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 4: Rincian Buku Kas / Transaksi Pengeluaran
  if (y + 30 > doc.internal.pageSize.getHeight() - 20) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(`4. RINCIAN ARUS KAS & PENGELUARAN MODAL (${expenses.length} TRANSAKSI)`, 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 2.1, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: SOFT_CREAM, textColor: BRAND_GREEN, fontStyle: 'bold' },
    head: [['No', 'Tanggal', 'Sumber', 'Kategori', 'Uraian Transaksi', 'Nominal']],
    body:
      expenses.length > 0
        ? expenses.map((e, idx) => [
            idx + 1,
            e.date || '-',
            e.source === 'MARKETPLACE' ? 'Katalog' : 'Manual',
            e.category || '-',
            e.item_name,
            formatRp(e.amount),
          ])
        : [['-', '-', '-', '-', 'Belum ada transaksi pengeluaran modal yang dicatat.', formatRp(0)]],
    foot: [['', '', '', '', 'TOTAL REALISASI PENGELUARAN MODAL', formatRp(totalSpent)]],
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 32 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 28 },
      4: { cellWidth: 64 },
      5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 5: Jejak Histori Aktivitas Pengolahan
  const logs = farm.activity_logs || [];
  if (logs.length > 0) {
    if (y + 30 > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_GREEN);
    doc.text('5. JEJAK HISTORI AKTIVITAS PENGOLAHAN (AUDIT TRAIL)', 14, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      theme: 'striped',
      styles: { fontSize: 7.5, cellPadding: 2, textColor: SLATE_DARK },
      headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Waktu', 'Aktivitas', 'Keterangan Detail']],
      body: logs.slice(0, 15).map((l) => [l.timestamp || '-', l.title, l.detail]),
      columnStyles: {
        0: { cellWidth: 36 },
        1: { cellWidth: 54, fontStyle: 'bold' },
        2: { cellWidth: 92 },
      },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  addSignatureBlock(doc, y, farm.owner_name || farmer.name, farm.location || farmer.location || '');
  addFootersToAllPages(doc);

  const prefix = isCompleted ? 'Laporan_Hasil_Panen' : 'Laporan_Progres_Lahan';
  const fileName = `${prefix}_${sanitizeFilename(farm.name)}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

export function downloadFarmResultCsv(farm: Farmland, farmer: ReportFarmerIdentity) {
  const plannedBudget = farm.harvest_summary?.planned_budget || farm.total_budget || Math.round((farm.land_size_ha || 1) * 6400000);
  const expenses = farm.capital_expenses || [];
  const totalSpent = farm.harvest_summary?.actual_total_cost || expenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

  const rows: (string | number | null | undefined)[][] = [
    ['LAPORAN HASIL PENGOLAHAN & REALISASI MODAL USAHATANI — AGRIBUDDY'],
    ['Nama Lahan', farm.name, 'Status', farm.status || 'ACTIVE'],
    ['Pemilik / Petani', farm.owner_name || farmer.name, 'Lokasi', farm.location],
    ['Komoditas', farm.commodity, 'Luas Lahan (Ha)', farm.land_size_ha],
    ['Tanggal Tanam', farm.planting_date || '-', 'Tanggal Panen / Target', farm.harvest_summary?.harvest_date || farm.target_harvest_date || '-'],
    [],
    ['RINGKASAN KEUANGAN & HASIL PANEN'],
    ['Plafon RAB Rencana (Rp)', plannedBudget, 'Total Realisasi Modal (Rp)', totalSpent],
    ['Selisih Anggaran (Rp)', plannedBudget - totalSpent, 'Serapan (%)', plannedBudget > 0 ? Math.round((totalSpent / plannedBudget) * 1000) / 10 : 0],
  ];

  if (farm.harvest_summary) {
    rows.push(
      ['Hasil Panen Riil (Kg)', farm.harvest_summary.actual_yield_kg, 'Harga Jual Aktual (Rp/Kg)', farm.harvest_summary.actual_selling_price_per_kg],
      ['Omzet Aktual (Rp)', farm.harvest_summary.actual_revenue, 'Laba Bersih Aktual (Rp)', farm.harvest_summary.actual_net_profit],
      ['HPP Aktual (Rp/Kg)', farm.harvest_summary.hpp_per_kg, 'ROI Aktual (%)', farm.harvest_summary.actual_roi_percentage]
    );
  }

  rows.push(
    [],
    ['RINCIAN TRANSAKSI BUKU MODAL'],
    ['No', 'Tanggal', 'Sumber', 'Kategori', 'Uraian Pengeluaran', 'Nominal (Rp)'],
    ...expenses.map((e, idx) => [idx + 1, e.date, e.source, e.category, e.item_name, e.amount]),
    ['', '', '', '', 'TOTAL REALISASI', totalSpent],
    [],
    ['JEJAK HISTORI AKTIVITAS'],
    ['Waktu', 'Aktivitas', 'Keterangan'],
    ...(farm.activity_logs || []).map((l) => [l.timestamp, l.title, l.detail])
  );

  const fileName = `Laporan_Pengolahan_${sanitizeFilename(farm.name)}_${new Date().toISOString().split('T')[0]}.csv`;
  triggerCsvDownload(fileName, rows);
}

// ============================================================================
// 3. REKAPITULASI PORTOFOLIO HISTORI USAHATANI (MULTI-MUSIM UNTUK KUR/BANK)
// ============================================================================
export function downloadHistoryPortfolioPdf(
  farmlands: Farmland[],
  rabHistory: FarmPlanHistoryItem[],
  farmer: ReportFarmerIdentity
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const docNo = `PORT-${Date.now().toString(36).toUpperCase().slice(-7)}`;

  let y = addDocumentHeader(
    doc,
    'Rekapitulasi Portofolio & Rekam Jejak Usahatani (Creditworthiness)',
    `Portofolio Historis — ${farmer.name || 'Petani AgriBuddy'}`,
    docNo
  );

  const completed = farmlands.filter((f) => f.status === 'COMPLETED');
  const active = farmlands.filter((f) => f.status !== 'DRAFT' && f.status !== 'COMPLETED');
  const totalYieldKg = completed.reduce((acc, f) => acc + (f.harvest_summary?.actual_yield_kg || 0), 0);
  const totalRevenue = completed.reduce((acc, f) => acc + (f.harvest_summary?.actual_revenue || 0), 0);
  const totalProfit = completed.reduce((acc, f) => acc + (f.harvest_summary?.actual_net_profit || 0), 0);
  const avgRoi =
    completed.length > 0
      ? Math.round(
          (completed.reduce((acc, f) => acc + (f.harvest_summary?.actual_roi_percentage || 0), 0) /
            completed.length) *
            10
        ) / 10
      : 0;

  // Section 1: Profil & Ringkasan Rekam Jejak
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('1. RINGKASAN REKAM JEJAK USAHATANI PETANI', 14, y);
  y += 4;

  const boxW = (pageWidth - 28 - 9) / 4;
  const kpis = [
    { label: 'SIKLUS USAHATANI', value: `${completed.length} Selesai`, sub: `${active.length} Sedang Berjalan` },
    { label: 'TOTAL PANEN RIIL', value: `${(totalYieldKg / 1000).toFixed(2)} Ton`, sub: `${totalYieldKg.toLocaleString('id-ID')} kg GKP` },
    { label: 'AKUMULASI LABA', value: formatRp(totalProfit), sub: `Omzet: ${formatRp(totalRevenue)}` },
    { label: 'RATA-RATA ROI', value: `${avgRoi}%`, sub: `${rabHistory.length} Riwayat RAB` },
  ];

  kpis.forEach((k, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(...SOFT_CREAM);
    doc.setDrawColor(...BRAND_LIME);
    doc.roundedRect(x, y, boxW, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(k.label, x + 2.5, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...BRAND_GREEN);
    doc.text(k.value, x + 2.5, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...SLATE_DARK);
    doc.text(k.sub, x + 2.5, y + 17.5);
  });

  y += 27;

  // Section 2: Tabel Riwayat Siklus Pengolahan Lahan
  const nonDrafts = farmlands.filter((f) => f.status !== 'DRAFT');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(`2. RIWAYAT PENGOLAHAN LAHAN & REALISASI HASIL (${nonDrafts.length} SIKLUS)`, 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 7.5, cellPadding: 2, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Nama Lahan & Komoditas', 'Status', 'Luas', 'Plafon RAB', 'Realisasi Modal', 'Panen / Laba Aktual']],
    body:
      nonDrafts.length > 0
        ? nonDrafts.map((f) => {
            const rab = f.harvest_summary?.planned_budget || f.total_budget || Math.round((f.land_size_ha || 1) * 6400000);
            const spent =
              f.harvest_summary?.actual_total_cost ||
              (f.capital_expenses || []).reduce((a, b) => a + (Number(b.amount) || 0), 0);
            const resultCol = f.harvest_summary
              ? `${f.harvest_summary.actual_yield_kg.toLocaleString('id-ID')} kg\nLaba: ${formatRp(f.harvest_summary.actual_net_profit)} (${f.harvest_summary.actual_roi_percentage}%)`
              : 'Siklus sedang berjalan';
            return [
              `${f.name}\n${f.commodity} • ${f.planting_date || '-'}`,
              f.status === 'COMPLETED' ? 'Selesai' : 'Aktif',
              `${f.land_size_ha} Ha`,
              formatRp(rab),
              formatRp(spent),
              resultCol,
            ];
          })
        : [['Belum ada riwayat pengolahan lahan.', '-', '-', '-', '-', '-']],
    columnStyles: {
      0: { cellWidth: 52 },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 28, halign: 'right' },
      5: { cellWidth: 40, halign: 'right' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 3: Riwayat Perencanaan RAB
  if (rabHistory.length > 0) {
    if (y + 30 > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_GREEN);
    doc.text(`3. RIWAYAT SIMULASI & PERENCANAAN RAB (${rabHistory.length} DOKUMEN)`, 14, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, textColor: SLATE_DARK },
      headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Tanggal', 'Nama Rencana & Komoditas', 'Luas', 'Total RAB', 'Proyeksi Laba', 'Est. ROI']],
      body: rabHistory.slice(0, 20).map((r) => [
        formatDateIndo(r.created_at),
        `${r.plan_name || r.commodity}\n${r.location}`,
        `${r.land_size_ha} Ha`,
        formatRp(r.financial_summary?.total_budget),
        formatRp(r.financial_summary?.projected_net_profit),
        `+${r.financial_summary?.roi_percentage ?? 0}%`,
      ]),
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 62 },
        2: { cellWidth: 18, halign: 'center' },
        3: { cellWidth: 28, halign: 'right' },
        4: { cellWidth: 28, halign: 'right' },
        5: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  addSignatureBlock(doc, y, farmer.name, farmer.location || '');
  addFootersToAllPages(doc);

  const fileName = `Portofolio_Histori_Usahatani_${sanitizeFilename(farmer.name)}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

export function downloadHistoryPortfolioCsv(
  farmlands: Farmland[],
  rabHistory: FarmPlanHistoryItem[],
  farmer: ReportFarmerIdentity
) {
  const nonDrafts = farmlands.filter((f) => f.status !== 'DRAFT');
  const rows: (string | number | null | undefined)[][] = [
    ['REKAPITULASI PORTOFOLIO & HISTORI USAHATANI — AGRIBUDDY'],
    ['Nama Petani', farmer.name, 'Tanggal Cetak', formatDateIndo()],
    [],
    ['RIWAYAT PENGOLAHAN LAHAN'],
    ['Nama Lahan', 'Status', 'Komoditas', 'Luas (Ha)', 'Tanggal Tanam', 'Plafon RAB (Rp)', 'Realisasi Modal (Rp)', 'Panen Riil (Kg)', 'Omzet Aktual (Rp)', 'Laba Bersih Aktual (Rp)', 'ROI Aktual (%)'],
    ...nonDrafts.map((f) => {
      const rab = f.harvest_summary?.planned_budget || f.total_budget || Math.round((f.land_size_ha || 1) * 6400000);
      const spent =
        f.harvest_summary?.actual_total_cost ||
        (f.capital_expenses || []).reduce((a, b) => a + (Number(b.amount) || 0), 0);
      return [
        f.name,
        f.status || 'ACTIVE',
        f.commodity,
        f.land_size_ha,
        f.planting_date || '-',
        rab,
        spent,
        f.harvest_summary?.actual_yield_kg ?? 0,
        f.harvest_summary?.actual_revenue ?? 0,
        f.harvest_summary?.actual_net_profit ?? 0,
        f.harvest_summary?.actual_roi_percentage ?? 0,
      ];
    }),
    [],
    ['RIWAYAT PERENCANAAN RAB'],
    ['Tanggal', 'Nama Rencana', 'Komoditas', 'Lokasi', 'Luas (Ha)', 'Total RAB (Rp)', 'Estimasi Panen (Kg)', 'Proyeksi Laba (Rp)', 'Est. ROI (%)'],
    ...rabHistory.map((r) => [
      formatDateIndo(r.created_at),
      r.plan_name || r.commodity,
      r.commodity,
      r.location,
      r.land_size_ha,
      r.financial_summary?.total_budget ?? 0,
      r.financial_summary?.projected_yield_kg ?? 0,
      r.financial_summary?.projected_net_profit ?? 0,
      r.financial_summary?.roi_percentage ?? 0,
    ]),
  ];

  const fileName = `Portofolio_Histori_${sanitizeFilename(farmer.name)}_${new Date().toISOString().split('T')[0]}.csv`;
  triggerCsvDownload(fileName, rows);
}

// ============================================================================
// 4. LAPORAN BUKU TANI (GUDANG SAPROTAN & LUMBUNG PANEN) — PDF & CSV
// ============================================================================
export function downloadBukuTaniPdf(
  inventory: InventoryItem[],
  harvests: HarvestItem[],
  farmer: ReportFarmerIdentity
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const docNo = `BKT-${Date.now().toString(36).toUpperCase().slice(-7)}`;

  let y = addDocumentHeader(
    doc,
    'Laporan Buku Tani — Inventaris Saprotan & Lumbung Panen',
    `Rekap Aset Logistik & Panen — ${farmer.name || 'Petani AgriBuddy'}`,
    docNo
  );

  const totalHarvestKg = harvests.reduce((a, b) => a + (Number(b.total_weight_kg) || 0), 0);
  const lowStockCount = inventory.filter((i) => i.is_low_stock || i.quantity <= i.min_threshold).length;

  // Section 1: Gudang Saprotan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(`1. INVENTARIS GUDANG SAPROTAN (${inventory.length} ITEM • ${lowStockCount} MENIPIS)`, 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['No', 'Nama Barang', 'Kategori', 'Stok', 'Batas Min.', 'Status']],
    body:
      inventory.length > 0
        ? inventory.map((item, idx) => [
            idx + 1,
            item.name,
            item.type,
            `${item.quantity} ${item.unit}`,
            `${item.min_threshold} ${item.unit}`,
            item.quantity <= item.min_threshold ? 'MENIPIS' : 'AMAN',
          ])
        : [['-', 'Belum ada catatan stok saprotan.', '-', '-', '-', '-']],
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 68, fontStyle: 'bold' },
      2: { cellWidth: 26, halign: 'center' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 26, halign: 'right' },
      5: { cellWidth: 24, halign: 'center', fontStyle: 'bold' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Section 2: Lumbung Hasil Panen
  if (y + 30 > doc.internal.pageSize.getHeight() - 20) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...BRAND_GREEN);
  doc.text(
    `2. CATATAN LUMBUNG HASIL PANEN (${harvests.length} ENTRI • TOTAL ${(totalHarvestKg / 1000).toFixed(2)} TON)`,
    14,
    y
  );
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: SLATE_DARK },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: SOFT_CREAM, textColor: BRAND_GREEN, fontStyle: 'bold' },
    head: [['No', 'Tanggal', 'Komoditas', 'Status', 'Berat (Kg)', 'Catatan']],
    body:
      harvests.length > 0
        ? harvests.map((h, idx) => [
            idx + 1,
            h.harvest_date || '-',
            h.commodity,
            h.status,
            `${(Number(h.total_weight_kg) || 0).toLocaleString('id-ID')} kg`,
            h.notes || '-',
          ])
        : [['-', '-', 'Belum ada catatan hasil panen.', '-', '0 kg', '-']],
    foot: [['', '', 'TOTAL HASIL PANEN TERCATAT', '', `${totalHarvestKg.toLocaleString('id-ID')} kg`, '']],
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 24 },
      2: { cellWidth: 50, fontStyle: 'bold' },
      3: { cellWidth: 28, halign: 'center' },
      4: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 44 },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;
  addSignatureBlock(doc, y, farmer.name, farmer.location || '');
  addFootersToAllPages(doc);

  const fileName = `Laporan_Buku_Tani_${sanitizeFilename(farmer.name)}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

export function downloadBukuTaniCsv(
  inventory: InventoryItem[],
  harvests: HarvestItem[],
  farmer: ReportFarmerIdentity
) {
  const rows: (string | number | null | undefined)[][] = [
    ['LAPORAN BUKU TANI (GUDANG SAPROTAN & LUMBUNG PANEN) — AGRIBUDDY'],
    ['Nama Petani', farmer.name, 'Tanggal Cetak', formatDateIndo()],
    [],
    ['GUDANG SAPROTAN'],
    ['No', 'Nama Barang', 'Kategori', 'Jumlah', 'Satuan', 'Batas Min', 'Catatan'],
    ...inventory.map((i, idx) => [idx + 1, i.name, i.type, i.quantity, i.unit, i.min_threshold, i.notes || '']),
    [],
    ['LUMBUNG HASIL PANEN'],
    ['No', 'Tanggal Panen', 'Komoditas', 'Berat (Kg)', 'Status', 'Catatan'],
    ...harvests.map((h, idx) => [idx + 1, h.harvest_date, h.commodity, h.total_weight_kg, h.status, h.notes || '']),
  ];
  const fileName = `Buku_Tani_${sanitizeFilename(farmer.name)}_${new Date().toISOString().split('T')[0]}.csv`;
  triggerCsvDownload(fileName, rows);
}

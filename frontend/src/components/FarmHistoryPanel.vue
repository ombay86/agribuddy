<template>
  <div class="space-y-6 max-w-6xl mx-auto">
    <!-- Banner Portofolio & Akses Pendanaan -->
    <div
      class="bg-gradient-to-br from-[#324d1d] via-[#324d1d] to-[#243814] text-white rounded-3xl p-5 sm:p-6 shadow-md space-y-5"
    >
      <div
        class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4"
      >
        <div class="space-y-1">
          <span
            class="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#99c30c] bg-[#99c30c]/15 px-2.5 py-0.5 rounded-full border border-[#99c30c]/30"
          >
            <History :size="12" /> Pemantauan Histori & Berkas Pendanaan
          </span>
          <h2 class="text-lg sm:text-xl font-bold text-white">
            Rekam Jejak RAB, Pengolahan Lahan & Laporan Hasil Panen
          </h2>
          <p class="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Pantau riwayat perencanaan anggaran dan realisasi setiap musim tanam. Unduh berkas
            resmi berformat PDF maupun Excel/CSV sebagai dokumen pendukung pengajuan pendanaan
            (KUR, perbankan, koperasi, atau mitra investor).
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button
            @click="handleDownloadPortfolioPdf"
            type="button"
            class="bg-[#99c30c] hover:bg-[#8ab00a] text-[#1a2b0d] font-bold text-xs py-2.5 px-4 rounded-xl shadow-sm active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown :size="15" />
            <span>Unduh Portofolio (PDF)</span>
          </button>
          <button
            @click="handleDownloadPortfolioCsv"
            type="button"
            class="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs py-2.5 px-3.5 rounded-xl active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet :size="15" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      <!-- 4 KPI Cards Portofolio -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10 space-y-1">
          <span class="text-[10px] font-bold text-[#fff2d9] uppercase tracking-wider block">
            Siklus Pengolahan
          </span>
          <div class="text-lg sm:text-xl font-bold text-white">
            {{ completedFarms.length }}
            <span class="text-xs font-semibold text-[#99c30c]">Selesai</span>
          </div>
          <span class="text-[10px] text-slate-300 block">
            {{ activeFarms.length }} lahan sedang berjalan
          </span>
        </div>

        <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10 space-y-1">
          <span class="text-[10px] font-bold text-[#fff2d9] uppercase tracking-wider block">
            Total Panen Tercatat
          </span>
          <div class="text-lg sm:text-xl font-bold text-[#99c30c]">
            {{ (totalRealizedYieldKg / 1000).toFixed(2) }}
            <span class="text-xs font-semibold text-white">Ton</span>
          </div>
          <span class="text-[10px] text-slate-300 block">
            {{ totalRealizedYieldKg.toLocaleString('id-ID') }} kg GKP terealisasi
          </span>
        </div>

        <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10 space-y-1">
          <span class="text-[10px] font-bold text-[#fff2d9] uppercase tracking-wider block">
            Akumulasi Laba & ROI
          </span>
          <div class="text-base sm:text-lg font-bold text-[#fed701] truncate">
            Rp {{ totalRealizedProfit.toLocaleString('id-ID') }}
          </div>
          <span class="text-[10px] text-slate-300 block">
            Rata-rata ROI: <strong class="text-white">{{ avgRealizedRoi }}%</strong>
          </span>
        </div>

        <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5 border border-white/10 space-y-1">
          <span class="text-[10px] font-bold text-[#fff2d9] uppercase tracking-wider block">
            Arsip Perencanaan RAB
          </span>
          <div class="text-lg sm:text-xl font-bold text-white">
            {{ rabHistory.length }}
            <span class="text-xs font-semibold text-slate-300">Dokumen</span>
          </div>
          <span class="text-[10px] text-[#99c30c] block">
            Siap cetak proposal pendanaan
          </span>
        </div>
      </div>
    </div>

    <!-- Sub-tab Switcher: Histori Pengolahan vs Histori RAB -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div
        class="inline-flex p-1 bg-slate-100/90 rounded-2xl gap-1 border border-slate-200/80 shadow-2xs w-full sm:w-auto"
      >
        <button
          @click="activeSubTab = 'pengolahan'"
          type="button"
          class="flex-1 sm:flex-none py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="
            activeSubTab === 'pengolahan'
              ? 'bg-white text-[#324d1d] shadow-2xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-800'
          "
        >
          <ClipboardCheck :size="14" />
          <span>Histori Pengolahan</span>
          <span
            class="text-[10px] px-1.5 py-0.5 rounded-full"
            :class="
              activeSubTab === 'pengolahan'
                ? 'bg-[#99c30c]/20 text-[#324d1d]'
                : 'bg-slate-200 text-slate-600'
            "
          >
            {{ nonDraftFarms.length }}
          </span>
        </button>

        <button
          @click="activeSubTab = 'rab'"
          type="button"
          class="flex-1 sm:flex-none py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="
            activeSubTab === 'rab'
              ? 'bg-white text-[#324d1d] shadow-2xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-800'
          "
        >
          <FileText :size="14" />
          <span>Histori Perencanaan RAB</span>
          <span
            class="text-[10px] px-1.5 py-0.5 rounded-full"
            :class="
              activeSubTab === 'rab'
                ? 'bg-[#99c30c]/20 text-[#324d1d]'
                : 'bg-slate-200 text-slate-600'
            "
          >
            {{ rabHistory.length }}
          </span>
        </button>
      </div>

      <!-- Filter Status untuk Histori Pengolahan -->
      <div v-if="activeSubTab === 'pengolahan'" class="flex items-center gap-1.5 flex-wrap">
        <button
          v-for="f in [
            { key: 'ALL', label: 'Semua' },
            { key: 'COMPLETED', label: 'Selesai Panen' },
            { key: 'ACTIVE', label: 'Sedang Berjalan' },
          ]"
          :key="f.key"
          @click="farmStatusFilter = f.key as any"
          type="button"
          class="px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer"
          :class="
            farmStatusFilter === f.key
              ? 'bg-[#324d1d] text-white border-[#324d1d]'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-[#fff2d9]'
          "
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <!-- ==================== SUB-TAB 1: HISTORI PENGOLAHAN LAHAN ==================== -->
    <div v-if="activeSubTab === 'pengolahan'" class="space-y-4">
      <div
        v-if="filteredFarms.length === 0"
        class="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-2"
      >
        <h4 class="text-sm font-bold text-slate-800">Belum Ada Riwayat Pengolahan Lahan</h4>
        <p class="text-xs text-slate-500 max-w-md mx-auto">
          Lahan yang sedang digarap maupun musim tanam yang sudah selesai panen akan otomatis
          terekam di sini beserta laporan realisasi biaya dan hasil panennya.
        </p>
      </div>

      <div v-else class="space-y-4">
        <!-- Grafik Visual Perbandingan Kinerja Antar Musim -->
        <ComparisonBarChart
          title="Grafik Perbandingan RAB, Realisasi Modal & Laba Bersih"
          subtitle="Evaluasi visual efisiensi anggaran dan profitabilitas lintas petak / musim tanam"
          primary-label="Plafon RAB"
          secondary-label="Realisasi Modal"
          tertiary-label="Laba Bersih Aktual"
          :items="historyChartItems"
        />

        <div
          v-for="farm in filteredFarms"
          :key="farm.id"
          class="bg-white border border-slate-200/90 hover:border-[#324d1d]/60 rounded-3xl p-5 shadow-xs space-y-4 transition-all"
        >
          <!-- Header Card -->
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  class="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full tracking-wider"
                  :class="
                    farm.status === 'COMPLETED'
                      ? 'bg-[#99c30c]/25 text-[#324d1d] border border-[#99c30c]/50'
                      : 'bg-[#fed701]/25 text-[#324d1d] border border-[#fed701]/60'
                  "
                >
                  {{ farm.status === 'COMPLETED' ? 'Selesai Panen (Arsip)' : 'Sedang Berjalan' }}
                </span>
                <span class="text-[11px] font-semibold text-slate-500">
                  Tanam: {{ farm.planting_date || '-' }}
                </span>
                <span
                  v-if="farm.harvest_summary?.harvest_date"
                  class="text-[11px] font-semibold text-[#324d1d]"
                >
                  • Panen: {{ farm.harvest_summary.harvest_date }}
                </span>
              </div>

              <h3 class="text-base font-bold text-slate-800">{{ farm.name }}</h3>
              <p class="text-xs text-slate-500">
                {{ farm.land_size_ha }} Ha • {{ farm.commodity }} • {{ farm.location }}
              </p>
            </div>

            <!-- Action Buttons Unduh Laporan -->
            <div class="flex items-center gap-2 flex-wrap shrink-0">
              <button
                @click="handleDownloadFarmPdf(farm)"
                type="button"
                class="bg-[#324d1d]/90 hover:bg-[#324d1d] text-white text-xs font-bold py-2 px-3 rounded-xl shadow-2xs active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <FileDown :size="14" />
                <span>Unduh Laporan (PDF)</span>
              </button>
              <button
                @click="handleDownloadFarmCsv(farm)"
                type="button"
                class="bg-[#fff2d9] hover:bg-[#fed701]/30 text-[#324d1d] border border-slate-200 text-xs font-bold py-2 px-3 rounded-xl active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet :size="14" />
                <span>CSV</span>
              </button>
              <button
                v-if="farm.status !== 'COMPLETED'"
                @click="$emit('open-farm-control', farm)"
                type="button"
                class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 px-3 rounded-xl active:scale-95 transition-all cursor-pointer"
              >
                Buka Kontrol
              </button>
            </div>
          </div>

          <!-- Ringkasan Perbandingan RAB vs Realisasi & Hasil -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="bg-[#fff2d9]/70 border border-slate-200/70 rounded-2xl p-3">
              <span class="text-[10px] font-bold text-slate-500 uppercase block">Plafon RAB</span>
              <span class="text-sm font-bold text-slate-800 block mt-0.5">
                Rp {{ getFarmPlannedBudget(farm).toLocaleString('id-ID') }}
              </span>
              <span class="text-[10px] text-slate-500 block">Target awal</span>
            </div>

            <div class="bg-[#fff2d9]/70 border border-slate-200/70 rounded-2xl p-3">
              <span class="text-[10px] font-bold text-slate-500 uppercase block">Realisasi Modal</span>
              <span class="text-sm font-bold text-[#324d1d] block mt-0.5">
                Rp {{ getFarmActualSpent(farm).toLocaleString('id-ID') }}
              </span>
              <span
                class="text-[10px] font-bold block"
                :class="
                  getFarmActualSpent(farm) <= getFarmPlannedBudget(farm)
                    ? 'text-[#324d1d]'
                    : 'text-rose-600'
                "
              >
                {{ getBudgetEfficiencyLabel(farm) }}
              </span>
            </div>

            <div class="bg-[#fff2d9]/70 border border-slate-200/70 rounded-2xl p-3">
              <span class="text-[10px] font-bold text-slate-500 uppercase block">
                {{ farm.harvest_summary ? 'Hasil Panen Riil' : 'Progres Budidaya' }}
              </span>
              <span class="text-sm font-bold text-slate-800 block mt-0.5">
                <template v-if="farm.harvest_summary">
                  {{ farm.harvest_summary.actual_yield_kg.toLocaleString('id-ID') }} kg
                </template>
                <template v-else>
                  {{ getCompletedPhaseCount(farm) }} / 5 Fase
                </template>
              </span>
              <span class="text-[10px] text-slate-500 block">
                <template v-if="farm.harvest_summary">
                  Omzet: Rp {{ farm.harvest_summary.actual_revenue.toLocaleString('id-ID') }}
                </template>
                <template v-else>
                  {{ farm.capital_expenses?.length || 0 }} transaksi kas
                </template>
              </span>
            </div>

            <div class="bg-[#99c30c]/15 border border-[#99c30c]/40 rounded-2xl p-3">
              <span class="text-[10px] font-bold text-[#324d1d] uppercase block">
                {{ farm.harvest_summary ? 'Laba Bersih & ROI' : 'Sisa Plafon RAB' }}
              </span>
              <span class="text-sm font-bold text-[#324d1d] block mt-0.5">
                <template v-if="farm.harvest_summary">
                  Rp {{ farm.harvest_summary.actual_net_profit.toLocaleString('id-ID') }}
                </template>
                <template v-else>
                  Rp {{ Math.max(0, getFarmPlannedBudget(farm) - getFarmActualSpent(farm)).toLocaleString('id-ID') }}
                </template>
              </span>
              <span class="text-[10px] font-bold text-[#324d1d] block">
                <template v-if="farm.harvest_summary">
                  ROI Aktual: {{ farm.harvest_summary.actual_roi_percentage }}%
                </template>
                <template v-else>
                  Serapan {{ getAbsorptionPercent(farm) }}%
                </template>
              </span>
            </div>
          </div>

          <!-- Catatan Hasil Panen jika ada -->
          <div
            v-if="farm.harvest_summary?.notes"
            class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700"
          >
            <strong class="text-[#324d1d]">Catatan Panen:</strong> {{ farm.harvest_summary.notes }}
          </div>

          <!-- Expandable Audit Trail / Log Histori Aktivitas -->
          <div class="pt-2 border-t border-slate-100">
            <button
              @click="toggleLogs(farm.id)"
              type="button"
              class="text-xs font-bold text-[#324d1d] hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <Clock :size="13" />
              <span>
                {{
                  expandedLogIds.has(farm.id)
                    ? 'Sembunyikan Jejak Histori Aktivitas'
                    : `Lihat Jejak Histori Aktivitas (${farm.activity_logs?.length || 0} log)`
                }}
              </span>
              <ChevronDown
                :size="14"
                class="transition-transform"
                :class="expandedLogIds.has(farm.id) ? 'rotate-180' : ''"
              />
            </button>

            <div
              v-if="expandedLogIds.has(farm.id)"
              class="mt-3 space-y-2 pl-3 border-l-2 border-[#99c30c]/60 max-h-60 overflow-y-auto pr-1"
            >
              <div
                v-for="log in farm.activity_logs || []"
                :key="log.id"
                class="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-xs"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-slate-800">{{ log.title }}</span>
                  <span class="text-[10px] text-slate-400 shrink-0">{{ log.timestamp }}</span>
                </div>
                <p class="text-[11px] text-slate-600 mt-0.5">{{ log.detail }}</p>
              </div>
              <p
                v-if="!farm.activity_logs || farm.activity_logs.length === 0"
                class="text-xs text-slate-400 italic"
              >
                Belum ada catatan log aktivitas.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== SUB-TAB 2: HISTORI PERENCANAAN RAB ==================== -->
    <div v-else-if="activeSubTab === 'rab'" class="space-y-4">
      <div
        v-if="rabHistory.length === 0"
        class="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center space-y-2"
      >
        <h4 class="text-sm font-bold text-slate-800">Belum Ada Riwayat Perencanaan RAB</h4>
        <p class="text-xs text-slate-500 max-w-md mx-auto">
          Setiap kali Anda melakukan kalkulasi RAB di menu Rencana Tanam, arsip perhitungan akan
          otomatis tersimpan di sini agar mudah dipantau dan diunduh kapan saja.
        </p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="item in rabHistory"
          :key="item.id"
          class="bg-white border border-slate-200/90 hover:border-[#324d1d]/60 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4 transition-all"
        >
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span
                    class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#99c30c]/20 text-[#324d1d]"
                  >
                    Arsip RAB
                  </span>
                  <span class="text-[10px] font-semibold text-slate-400">
                    {{ formatDateShort(item.created_at) }}
                  </span>
                </div>
                <h4 class="text-sm font-bold text-slate-800 mt-1.5">
                  {{ item.plan_name || `Rencana ${item.commodity}` }}
                </h4>
                <p class="text-[11px] text-slate-500 mt-0.5">
                  {{ item.land_size_ha }} Ha • {{ item.commodity }} • {{ item.location }}
                </p>
              </div>

              <button
                @click="$emit('delete-rab-history', item.id)"
                type="button"
                title="Hapus riwayat RAB ini"
                class="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-all cursor-pointer"
              >
                <Trash2 :size="14" />
              </button>
            </div>

            <div class="grid grid-cols-3 gap-2 text-xs">
              <div class="bg-[#fff2d9]/80 rounded-xl p-2.5 border border-slate-100">
                <span class="text-[9px] font-bold text-slate-500 uppercase block">Total RAB</span>
                <span class="font-bold text-[#324d1d] block mt-0.5">
                  Rp {{ (item.financial_summary?.total_budget || 0).toLocaleString('id-ID') }}
                </span>
              </div>
              <div class="bg-[#fff2d9]/80 rounded-xl p-2.5 border border-slate-100">
                <span class="text-[9px] font-bold text-slate-500 uppercase block">Proyeksi Laba</span>
                <span class="font-bold text-slate-800 block mt-0.5">
                  Rp {{ (item.financial_summary?.projected_net_profit || 0).toLocaleString('id-ID') }}
                </span>
              </div>
              <div class="bg-[#99c30c]/15 rounded-xl p-2.5 border border-[#99c30c]/30">
                <span class="text-[9px] font-bold text-[#324d1d] uppercase block">Est. ROI</span>
                <span class="font-bold text-[#324d1d] block mt-0.5">
                  +{{ item.financial_summary?.roi_percentage ?? 0 }}%
                </span>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5">
              <button
                @click="handleDownloadRabPdf(item)"
                type="button"
                class="bg-[#324d1d]/90 hover:bg-[#324d1d] text-white text-xs font-bold py-1.5 px-3 rounded-xl active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
              >
                <FileDown :size="13" />
                <span>Unduh PDF</span>
              </button>
              <button
                @click="handleDownloadRabCsv(item)"
                type="button"
                class="bg-[#fff2d9] hover:bg-[#fed701]/30 text-[#324d1d] border border-slate-200 text-xs font-bold py-1.5 px-2.5 rounded-xl active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet :size="13" />
                <span>CSV</span>
              </button>
            </div>

            <button
              @click="$emit('load-rab-to-wizard', item)"
              type="button"
              class="text-xs font-bold text-[#324d1d] hover:bg-[#99c30c]/15 py-1.5 px-2.5 rounded-xl transition-all cursor-pointer"
            >
              Buka di Kalkulator
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Farmland, FarmPlanHistoryItem } from '@/services/api';
import {
  downloadRabPlanPdf,
  downloadRabPlanCsv,
  downloadFarmResultPdf,
  downloadFarmResultCsv,
  downloadHistoryPortfolioPdf,
  downloadHistoryPortfolioCsv,
  type ReportFarmerIdentity,
} from '@/utils/reportExporter';
import {
  History,
  FileDown,
  FileSpreadsheet,
  ClipboardCheck,
  FileText,
  Clock,
  ChevronDown,
  Trash2,
} from 'lucide-vue-next';
import ComparisonBarChart from '@/components/ui/ComparisonBarChart.vue';

const props = defineProps<{
  farmlands: Farmland[];
  rabHistory: FarmPlanHistoryItem[];
  farmerIdentity: ReportFarmerIdentity;
}>();

defineEmits<{
  (e: 'load-rab-to-wizard', item: FarmPlanHistoryItem): void;
  (e: 'delete-rab-history', historyId: string): void;
  (e: 'open-farm-control', farm: Farmland): void;
}>();

const activeSubTab = ref<'pengolahan' | 'rab'>('pengolahan');
const farmStatusFilter = ref<'ALL' | 'COMPLETED' | 'ACTIVE'>('ALL');
const expandedLogIds = ref<Set<string>>(new Set());

const toggleLogs = (farmId: string) => {
  const next = new Set(expandedLogIds.value);
  if (next.has(farmId)) next.delete(farmId);
  else next.add(farmId);
  expandedLogIds.value = next;
};

const nonDraftFarms = computed(() =>
  props.farmlands
    .filter((f) => f.status !== 'DRAFT')
    .sort((a, b) => {
      // COMPLETED terbaru di atas, lalu ACTIVE terbaru
      if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return -1;
      if (a.status !== 'COMPLETED' && b.status === 'COMPLETED') return 1;
      return (
        new Date(b.completed_at || b.created_at || 0).getTime() -
        new Date(a.completed_at || a.created_at || 0).getTime()
      );
    })
);

const completedFarms = computed(() =>
  props.farmlands.filter((f) => f.status === 'COMPLETED')
);

const activeFarms = computed(() =>
  props.farmlands.filter((f) => f.status !== 'DRAFT' && f.status !== 'COMPLETED')
);

const filteredFarms = computed(() => {
  if (farmStatusFilter.value === 'COMPLETED') return completedFarms.value;
  if (farmStatusFilter.value === 'ACTIVE') return activeFarms.value;
  return nonDraftFarms.value;
});

const totalRealizedYieldKg = computed(() =>
  completedFarms.value.reduce((acc, f) => acc + (f.harvest_summary?.actual_yield_kg || 0), 0)
);

const totalRealizedProfit = computed(() =>
  completedFarms.value.reduce((acc, f) => acc + (f.harvest_summary?.actual_net_profit || 0), 0)
);

const avgRealizedRoi = computed(() => {
  if (completedFarms.value.length === 0) return 0;
  const sum = completedFarms.value.reduce(
    (acc, f) => acc + (f.harvest_summary?.actual_roi_percentage || 0),
    0
  );
  return Math.round((sum / completedFarms.value.length) * 10) / 10;
});

const getFarmPlannedBudget = (farm: Farmland) => {
  return (
    farm.harvest_summary?.planned_budget ||
    farm.total_budget ||
    Math.round((farm.land_size_ha || 1) * 6400000)
  );
};

const getFarmActualSpent = (farm: Farmland) => {
  if (farm.harvest_summary?.actual_total_cost !== undefined) {
    return farm.harvest_summary.actual_total_cost;
  }
  return (farm.capital_expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
};

const historyChartItems = computed(() =>
  filteredFarms.value.slice(0, 6).map((farm) => ({
    label: farm.name,
    meta:
      farm.status === 'COMPLETED' && farm.harvest_summary
        ? `ROI ${farm.harvest_summary.actual_roi_percentage}% • ${farm.harvest_summary.actual_yield_kg.toLocaleString('id-ID')} kg`
        : `${farm.land_size_ha} Ha • Aktif`,
    primary: getFarmPlannedBudget(farm),
    secondary: getFarmActualSpent(farm),
    tertiary: farm.harvest_summary?.actual_net_profit ?? 0,
  }))
);

const getAbsorptionPercent = (farm: Farmland) => {
  const rab = getFarmPlannedBudget(farm);
  if (rab <= 0) return 0;
  return Math.round((getFarmActualSpent(farm) / rab) * 1000) / 10;
};

const getBudgetEfficiencyLabel = (farm: Farmland) => {
  const rab = getFarmPlannedBudget(farm);
  const spent = getFarmActualSpent(farm);
  const diff = rab - spent;
  if (diff >= 0) return `Hemat Rp ${diff.toLocaleString('id-ID')}`;
  return `Lebih Rp ${Math.abs(diff).toLocaleString('id-ID')}`;
};

const getCompletedPhaseCount = (farm: Farmland) => {
  return (farm.timeline_phases || []).filter((p) => p.status === 'SELESAI').length;
};

const formatDateShort = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const handleDownloadPortfolioPdf = () => {
  downloadHistoryPortfolioPdf(props.farmlands, props.rabHistory, props.farmerIdentity);
};

const handleDownloadPortfolioCsv = () => {
  downloadHistoryPortfolioCsv(props.farmlands, props.rabHistory, props.farmerIdentity);
};

const handleDownloadFarmPdf = (farm: Farmland) => {
  downloadFarmResultPdf(farm, props.farmerIdentity);
};

const handleDownloadFarmCsv = (farm: Farmland) => {
  downloadFarmResultCsv(farm, props.farmerIdentity);
};

const handleDownloadRabPdf = (item: FarmPlanHistoryItem) => {
  downloadRabPlanPdf(item, item.plan_name || item.commodity, props.farmerIdentity, item.ownership_type);
};

const handleDownloadRabCsv = (item: FarmPlanHistoryItem) => {
  downloadRabPlanCsv(item, item.plan_name || item.commodity, props.farmerIdentity);
};
</script>

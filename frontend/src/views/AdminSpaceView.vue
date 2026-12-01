<template>
  <PageLayout>
    <!-- Hero Banner Khusus Administrator di Sisi Aplikasi -->
    <div class="bg-gradient-to-r from-[#1d2f11] via-[#2b4519] to-[#324d1d] text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-[#99c30c]/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div class="space-y-2.5 max-w-2xl">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider bg-[#99c30c] text-[#1d2f11] px-3 py-1 rounded-full">
            <ShieldCheck :size="13" /> Klasifikasi Akun: ADMIN
          </span>
          <span class="text-[11px] font-bold bg-white/10 text-emerald-100 px-3 py-1 rounded-full border border-white/15">
            Sesi Terisolasi (Bukan Akun Petani)
          </span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Ruang Administrator AgriBuddy
        </h1>
        <p class="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
          Anda sedang berada di sisi antarmuka aplikasi menggunakan akun resmi <strong>{{ currentPersona.name }} (@{{ currentPersona.username }})</strong>.
          Gunakan halaman ini untuk memantau status ekosistem secara cepat, meninjau tampilan fitur petani, atau masuk ke Backoffice CMS.
        </p>
      </div>

      <div class="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
        <router-link
          to="/backoffice"
          class="px-5 py-3 rounded-2xl bg-[#99c30c] hover:bg-[#a9d516] text-[#1a2b0d] text-xs sm:text-sm font-extrabold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          <LayoutDashboard :size="17" />
          <span>Buka Backoffice CMS</span>
        </router-link>
        <button
          @click="loadOverview"
          :disabled="isLoading"
          class="px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw :size="14" :class="{ 'animate-spin': isLoading }" />
          <span>Segarkan Ringkasan</span>
        </button>
      </div>
    </div>

    <!-- Ringkasan Cepat Ekosistem -->
    <div v-if="overview" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-bold">Total Pengguna</span>
          <Users :size="18" class="text-[#324d1d]" />
        </div>
        <div class="text-2xl font-extrabold text-slate-800 mt-2">{{ overview.stats.total_users }}</div>
        <span class="text-[11px] text-slate-500">Akun terdaftar (User)</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-bold">Lahan Sawah</span>
          <MapPin :size="18" class="text-[#324d1d]" />
        </div>
        <div class="text-2xl font-extrabold text-slate-800 mt-2">
          {{ overview.stats.total_farmlands }}
          <span class="text-xs font-bold text-[#324d1d]">({{ overview.stats.total_land_ha }} Ha)</span>
        </div>
        <span class="text-[11px] text-slate-500">Petak terpantau GIS</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-bold">Direktori Layanan</span>
          <Store :size="18" class="text-amber-600" />
        </div>
        <div class="text-2xl font-extrabold text-slate-800 mt-2">{{ overview.stats.total_services }}</div>
        <span class="text-[11px] text-slate-500">{{ overview.stats.total_partners }} mitra terverifikasi</span>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-bold">Diagnosa Agri AI</span>
          <Sparkles :size="18" class="text-teal-600" />
        </div>
        <div class="text-2xl font-extrabold text-slate-800 mt-2">{{ overview.stats.total_diagnoses }}</div>
        <span class="text-[11px] text-slate-500">{{ overview.system.database_mode }}</span>
      </div>
    </div>

    <!-- Pintasan Pratinjau Fitur Sisi Pengguna -->
    <div class="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
      <div class="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 class="text-base font-extrabold text-slate-800">Pratinjau Modul Sisi Pengguna</h2>
          <p class="text-xs text-slate-500">
            Tinjau antarmuka aplikasi petani secara langsung tanpa menimpa sesi akun petani lain.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <router-link
          v-for="link in previewLinks"
          :key="link.to"
          :to="link.to"
          class="p-4 rounded-2xl border border-slate-200 hover:border-[#99c30c] hover:bg-[#99c30c]/5 transition-all flex items-start gap-3.5 group"
        >
          <div class="w-10 h-10 rounded-xl bg-[#324d1d]/10 text-[#324d1d] group-hover:bg-[#324d1d] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
            <component :is="link.icon" :size="19" />
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="text-sm font-extrabold text-slate-800 group-hover:text-[#324d1d]">{{ link.title }}</h3>
            <p class="text-xs text-slate-500 mt-0.5 leading-snug">{{ link.desc }}</p>
          </div>
          <ChevronRight :size="16" class="text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0 mt-1" />
        </router-link>
      </div>
    </div>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import {
  ShieldCheck,
  LayoutDashboard,
  RefreshCw,
  Users,
  MapPin,
  Store,
  Sparkles,
  Activity,
  CalendarDays,
  Package,
  ChevronRight
} from 'lucide-vue-next';
import PageLayout from '@/components/layout/PageLayout.vue';
import { useUserState } from '@/services/userState';
import { adminApi, AdminOverview } from '@/services/adminApi';

const { currentPersona } = useUserState();
const overview = ref<AdminOverview | null>(null);
const isLoading = ref(false);

const previewLinks = [
  { to: '/', title: 'Monitoring Sawah & Cuaca', desc: 'Tinjau peta GIS Leaflet, telemetri cuaca, dan irigasi cerdas.', icon: Activity },
  { to: '/rencana', title: 'Rencana Tani & RAB', desc: 'Tinjau kalkulator RAB 12 item, proyeksi finansial, dan fase tanam.', icon: CalendarDays },
  { to: '/dokter', title: 'Agri AI (Dokter Tani)', desc: 'Uji diagnosis foto daun padi dan percakapan asisten AI.', icon: Sparkles },
  { to: '/buku-tani', title: 'Buku Tani (Gudang & Panen)', desc: 'Tinjau tampilan stok saprotan dan pencatatan hasil panen.', icon: Package },
  { to: '/layanan', title: 'Direktori Layanan Mitra', desc: 'Tinjau katalog mitra jasa traktor, kios, dan tombol WhatsApp Direct.', icon: Store },
  { to: '/backoffice', title: 'Kelola Konten (Backoffice CMS)', desc: 'Tambah, edit, hapus seluruh 18 koleksi data & kirim broadcast.', icon: LayoutDashboard }
];

async function loadOverview() {
  try {
    isLoading.value = true;
    overview.value = await adminApi.getOverview();
  } catch (err) {
    console.error('Gagal memuat overview admin:', err);
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  loadOverview();
});
</script>

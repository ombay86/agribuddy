<template>
  <aside
    class="hidden md:flex flex-col bg-[#324d1d] text-slate-100 h-screen sticky top-0 shrink-0 z-40 border-r border-[#99c30c]/20 shadow-xl overflow-hidden justify-between select-none transition-all duration-300 ease-in-out"
    :class="isCollapsed ? 'w-20' : 'w-64 lg:w-72'"
  >
    <div
      class="space-y-4 flex-1 flex flex-col justify-start overflow-hidden transition-all duration-300"
      :class="isCollapsed ? 'p-3' : 'p-4 lg:p-5'"
    >
      <!-- Brand Logo & Header with Minimize Toggle -->
      <div v-if="!isCollapsed" class="flex items-center justify-between pb-1">
        <router-link to="/" class="flex items-center gap-3 group overflow-hidden">
          <div class="w-10 h-10 rounded-2xl bg-white/10 p-1 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0 border border-white/10">
            <img src="/logo/logo-color-icon.svg" alt="AgriBuddy Icon" class="w-full h-full object-contain" />
          </div>
          <div class="truncate">
            <div class="flex items-center gap-1.5">
              <h1 class="font-bold tracking-tight text-white group-hover:text-[#99c30c] transition-colors whitespace-nowrap">
                AgriBuddy
              </h1>
            </div>
            <p class="text-[10px] text-[#99c30c]/80 font-bold whitespace-nowrap">Sahabat Petani</p>
          </div>
        </router-link>

        <!-- Toggle Switch Button to Minimize Sidebar -->
        <button
          @click="toggleSidebar"
          class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#99c30c]/20 transition-all active:scale-95 flex items-center justify-center shrink-0 border border-transparent hover:border-[#99c30c]/30"
          title="Minimize Sidebar"
        >
          <PanelLeftClose :size="18" />
        </button>
      </div>

      <!-- Minimized Header View -->
      <div v-else class="flex flex-col items-center gap-2 pb-1">
        <button
          @click="toggleSidebar"
          class="w-full p-2 rounded-xl text-slate-400 hover:text-[#99c30c] hover:bg-[#99c30c]/20 transition-all active:scale-95 flex items-center justify-center border border-[#99c30c]/20 hover:border-[#99c30c]/30"
          title="Perluas Sidebar"
        >
          <PanelLeftOpen :size="18" class="text-[#99c30c]" />
        </button>

        <router-link to="/" class="group mt-1" title="AgriBuddy - Sahabat Petani">
          <div class="w-10 h-10 rounded-2xl bg-white/10 p-1 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform border border-white/10">
            <img src="/logo/logo-color-icon.svg" alt="AgriBuddy Icon" class="w-full h-full object-contain" />
          </div>
        </router-link>
      </div>

      <!-- Navigation Links -->
      <nav class="space-y-1 text-xs flex-1 overflow-y-auto no-scrollbar">
        <span v-if="!isCollapsed" class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-3 block mb-1.5">
          Modul Usahatani Cerdas
        </span>
        <div v-else class="border-t border-[#99c30c]/20 my-1.5 mx-1"></div>

        <!-- 1. Monitoring Sawah (Beranda) -->
        <SidebarLink
          to="/"
          title="Monitoring Sawah & Cuaca"
          label="Monitoring Sawah"
          :active="$route.path === '/' || $route.path === '/monitoring'"
          :collapsed="isCollapsed"
        >
          <Activity :size="18" class="shrink-0" />
        </SidebarLink>

        <!-- 2. Subgroup: Kelola Lahan (Rencana & Kontrol) -->
        <div class="space-y-1">
          <!-- Minimized Mode Link -->
          <router-link
            v-if="isCollapsed"
            to="/rencana"
            class="rounded-xl font-bold transition-all group flex items-center justify-center p-2.5 relative"
            :class="[
              $route.path === '/rencana' ? 'bg-[#99c30c] text-[#000] shadow-md' : 'text-[#fff] hover:bg-[#99c30c]/20 hover:text-[#000]/60'
            ]"
            title="Kelola Lahan"
          >
            <CalendarDays :size="18" class="shrink-0 text-[#99c30c]" />
          </router-link>

          <!-- Expanded Mode: Collapsible Header Button -->
          <button
            v-else
            @click="toggleRencanaSubmenu"
            type="button"
            class="w-full rounded-xl font-bold transition-all group flex items-center justify-between text-left cursor-pointer px-3 py-2.5"
            :class="[
              $route.path === '/rencana' 
                ? 'text-[#99c30c] font-extrabold bg-[#99c30c]/20 border border-[#99c30c]/30' 
                : 'text-slate-300 hover:bg-[#99c30c]/20 hover:text-white'
            ]"
          >
            <div class="flex items-center gap-3 truncate">
              <CalendarDays :size="18" class="shrink-0 text-[#99c30c]" />
              <span class="truncate text-xs font-bold">Kelola Lahan</span>
            </div>
            <div class="text-slate-400 group-hover:text-white transition-transform">
              <ChevronDown v-if="isRencanaOpen" :size="14" />
              <ChevronRight v-else :size="14" />
            </div>
          </button>

          <!-- Submenu Items (Indented) -->
          <div v-if="!isCollapsed && isRencanaOpen" class="pl-3 py-1 space-y-1 border-l border-[#99c30c]/30 ml-5 animate-in fade-in duration-200">
            <!-- Submenu 1: Rencana Tanam -->
            <SidebarSubLink
              to="/rencana?tab=rencana"
              label="Rencana Tanam"
              :active="$route.path === '/rencana' && $route.query.tab !== 'kontrol' && $route.query.tab !== 'ceklis' && $route.query.tab !== 'histori'"
            >
              <Calculator :size="14" class="shrink-0" />
            </SidebarSubLink>

            <!-- Submenu 2: Kontrol Tanam & Modal -->
            <SidebarSubLink
              to="/rencana?tab=kontrol"
              label="Kontrol Tanam & Modal"
              :active="$route.path === '/rencana' && ($route.query.tab === 'kontrol' || $route.query.tab === 'ceklis')"
            >
              <Scale :size="14" class="shrink-0" />
            </SidebarSubLink>

            <!-- Submenu 3: Histori & Laporan -->
            <SidebarSubLink
              to="/rencana?tab=histori"
              label="Histori & Laporan"
              :active="$route.path === '/rencana' && $route.query.tab === 'histori'"
            >
              <History :size="14" class="shrink-0" />
            </SidebarSubLink>
          </div>
        </div>

        <!-- 3. Agri AI -->
        <SidebarLink
          to="/dokter"
          title="Agri AI (Asisten Cerdas & Fitopatologi)"
          label="Agri AI"
          :active="$route.path === '/dokter'"
          :collapsed="isCollapsed"
        >
          <Sparkles :size="18" class="text-[#fed701] shrink-0" />
        </SidebarLink>

        <!-- 4. Buku Tani (Stok & Lumbung) -->
        <SidebarLink
          to="/buku-tani"
          title="Buku Tani (Gudang & Lumbung)"
          label="Buku Tani"
          :active="$route.path === '/buku-tani' || $route.path === '/inventaris' || $route.path === '/lumbung'"
          :collapsed="isCollapsed"
        >
          <Package :size="18" class="shrink-0" />
        </SidebarLink>

        <!-- 5. Direktori Layanan Ekosistem -->
        <SidebarLink
          to="/layanan"
          title="Direktori Layanan & Mitra"
          label="Direktori Layanan"
          :active="$route.path === '/layanan' || $route.path === '/katalog'"
          :collapsed="isCollapsed"
        >
          <Store :size="18" class="shrink-0" />
        </SidebarLink>

        <!-- 6. Profil Petani Mandiri -->
        <SidebarLink
          to="/profil"
          title="Profil Usahatani"
          label="Profil Usahatani"
          :active="$route.path === '/profil'"
          :collapsed="isCollapsed"
        >
          <User :size="18" class="shrink-0" />
        </SidebarLink>
      </nav>
    </div>

    <!-- Sidebar Footer: Cuaca & Tombol Keluar (Expanded View) -->
    <div v-if="!isCollapsed" class="p-4 border-t border-[#99c30c]/20 bg-black/60 space-y-3 shrink-0">
      <div class="flex items-center justify-between text-[11px] gap-2">
        <div class="flex text-[12px] items-center gap-1.5 font-bold text-slate-300 truncate">
          <span class="truncate">{{ weatherLocationLabel }}</span>
        </div>
        <span class="text-[#99c30c] font-extrabold shrink-0">{{ weather?.temp_celsius || 28 }}°C</span>
      </div>
      <p class="text-[11px] text-slate-400 leading-snug line-clamp-2">
        {{ weather?.advice_title || 'Kondisi sawah optimal untuk budidaya terencana.' }}
      </p>

      <div v-if="isAdmin" class="space-y-1.5">
        <router-link
          to="/admin-space"
          class="w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border"
          :class="$route.path === '/admin-space'
            ? 'bg-[#99c30c] text-[#1a2b0d] border-[#99c30c]'
            : 'bg-white/5 hover:bg-[#99c30c]/20 text-emerald-200 hover:text-[#c9f23f] border-white/10'"
          title="Ruang Admin"
        >
          <ShieldCheck :size="14" />
          <span>Ruang Admin</span>
        </router-link>

        <router-link
          to="/backoffice"
          class="w-full py-2 px-3 rounded-xl bg-[#99c30c]/15 hover:bg-[#99c30c] text-[#c9f23f] hover:text-[#1a2b0d] border border-[#99c30c]/30 text-xs font-bold transition-all flex items-center justify-center gap-2"
          title="Buka Backoffice CMS"
        >
          <ShieldCheck :size="14" />
          <span>Backoffice CMS</span>
        </router-link>
      </div>

      <button
        @click="handleLogout"
        class="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 hover:text-white hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-95"
        title="Keluar dari Akun"
      >
        <LogOut :size="14" />
        <span>Keluar dari Akun</span>
      </button>
    </div>

    <!-- Sidebar Footer: Minimized View -->
    <div v-else class="p-2.5 border-t border-[#99c30c]/20 bg-black/60 flex flex-col items-center gap-2.5 shrink-0">
      <div
        class="w-full py-2 rounded-xl bg-[#99c30c]/15 text-slate-300 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
        :title="`Cuaca: ${weather?.temp_celsius || 28}°C - ${weather?.advice_title || 'Optimal'}`"
      >
        <CloudSun :size="16" class="text-[#fed701]" />
        <span class="text-[10px] text-[#99c30c]">{{ weather?.temp_celsius || 28 }}°</span>
      </div>

      <router-link
        v-if="isAdmin"
        to="/backoffice"
        class="w-full p-2.5 rounded-xl bg-[#99c30c]/15 hover:bg-[#99c30c] text-[#c9f23f] hover:text-[#1a2b0d] border border-[#99c30c]/30 transition-all flex items-center justify-center active:scale-95"
        title="Buka Backoffice CMS"
      >
        <ShieldCheck :size="16" />
      </router-link>

      <button
        @click="handleLogout"
        class="w-full p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 transition-all flex items-center justify-center active:scale-95"
        title="Keluar dari Akun"
      >
        <LogOut :size="16" />
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useUserState } from '@/services/userState';
import { api, WeatherData } from '@/services/api';
import { 
  Activity, CalendarDays, Sparkles, 
  Package, Store, User, LogOut, 
  CloudSun, PanelLeftClose, PanelLeftOpen,
  ChevronDown, ChevronRight, Calculator, Scale, ShieldCheck, History
} from 'lucide-vue-next';
import SidebarLink from '@/components/nav/SidebarLink.vue';
import SidebarSubLink from '@/components/nav/SidebarSubLink.vue';

const router = useRouter();
const { logout, isAdmin, currentPersona } = useUserState();

const handleLogout = () => {
  logout();
  router.push('/login');
};

const isCollapsed = ref(localStorage.getItem('agribuddy_sidebar_collapsed') === 'true');
const isRencanaOpen = ref(true);

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
  localStorage.setItem('agribuddy_sidebar_collapsed', isCollapsed.value ? 'true' : 'false');
};

const toggleRencanaSubmenu = () => {
  isRencanaOpen.value = !isRencanaOpen.value;
};

const weather = ref<WeatherData | null>(null);
const detectedWeatherCity = ref<string>('');

const weatherLocationLabel = computed(() => {
  const loc = detectedWeatherCity.value || weather.value?.location || currentPersona.value?.location || 'Cuaca Sekitar';
  return loc.startsWith('Cuaca ') ? loc : `Cuaca ${loc.split(',')[0].trim()}`;
});

const fetchSidebarData = async () => {
  const loadWithCoords = async (lat?: number, lon?: number, village?: string) => {
    try {
      weather.value = await api.getWeather(lat, lon, village);
    } catch (err) {
      console.error('Error fetching sidebar data:', err);
    }
  };

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let areaName = '';
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`
          );
          const data = await resp.json();
          const a = data?.address || {};
          areaName = a.village || a.suburb || a.city_district || a.town || a.city || a.county || '';
          if (areaName) detectedWeatherCity.value = areaName;
        } catch {
          // ignore reverse geocode error
        }
        await loadWithCoords(lat, lon, areaName || undefined);
      },
      () => {
        loadWithCoords(undefined, undefined, currentPersona.value?.location);
      },
      { timeout: 6000 }
    );
  } else {
    await loadWithCoords(undefined, undefined, currentPersona.value?.location);
  }
};

onMounted(() => {
  fetchSidebarData();
});
</script>

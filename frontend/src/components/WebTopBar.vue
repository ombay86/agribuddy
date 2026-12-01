<template>
  <header class="bg-white border-b border-slate-200/90 sticky top-0 z-30 shadow-xs">
    <!-- Row 1: Logo, Title, Actions -->
    <div class="px-3 sm:px-6 md:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2">
    <!-- Left: Contextual Title & Breadcrumbs -->
    <div class="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
      <!-- Mobile Logo Icon -->
      <router-link to="/" class="md:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#99c30c]/10 text-white flex items-center justify-center p-1 shrink-0 border border-[#99c30c]/40 shadow-2xs" title="AgriBuddy">
        <img src="/logo/logo-color-icon.svg" alt="AgriBuddy Logo" class="w-full h-full object-contain" />
      </router-link>

      <!-- Contextual Title & Breadcrumbs -->
      <div class="min-w-0 flex-1">
        <div class="hidden sm:flex items-center gap-1 text-[11px] font-bold text-slate-400">
          <span>AgriBuddy</span>
          <span>/</span>
          <span class="text-[#324d1d] capitalize">{{ currentSectionName }}</span>
        </div>
        <h2 class="text-xs sm:text-sm md:text-base text-bold text-slate-800 tracking-tight leading-tight truncate">
          <span class="sm:hidden">{{ mobilePageTitle }}</span>
          <span class="hidden sm:inline">{{ currentPageTitle }}</span>
        </h2>
      </div>
    </div>

    <!-- Right: Notifications & User Profile -->
    <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
      <!-- Badge Eksklusif Mode Admin (Hanya Tampil untuk Akun ADMIN) -->
      <router-link
        v-if="isAdmin"
        to="/backoffice"
        class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1d2f11] hover:bg-[#324d1d] text-[#c9f23f] border border-[#99c30c]/40 text-[11px] font-extrabold shadow-xs transition-all shrink-0"
        title="Kembali ke Backoffice CMS"
      >
        <ShieldCheck :size="14" />
        <span class="hidden sm:inline">Mode Admin</span>
      </router-link>

      <!-- Dropdown Selector Petak Sawah (Khusus Halaman Dashboard & Selalu Sticky) -->
      <div
        v-if="isDashboardPage && globalFarmlands.length > 0"
        class="flex items-center gap-1 sm:gap-1.5 bg-slate-100 hover:bg-slate-200/90 border border-slate-200/90 rounded-2xl px-2 sm:px-2.5 py-1 sm:py-1.5 transition-all shadow-2xs shrink-0"
        title="Pilih petak sawah yang sedang dipantau di dashboard"
      >
        <div class="flex flex-col text-left pr-0.5">
          <span class="hidden sm:inline text-[9px] font-bold uppercase text-[#324d1d] leading-none">Petak Sawah:</span>
          <select
            v-model="activeFarmId"
            @change="setActiveFarmId(activeFarmId)"
            class="bg-transparent text-[11px] sm:text-xs font-bold text-slate-800 focus:outline-none cursor-pointer pr-1 py-0.5 truncate max-w-[85px] sm:max-w-[210px]"
          >
            <option v-for="f in globalFarmlands" :key="f.id" :value="f.id">
              {{ f.name }} ({{ f.land_size_ha }} Ha)
            </option>
          </select>
        </div>
      </div>

      <!-- Notification Bell -->
      <div ref="notifContainerRef" class="relative shrink-0">
        <button
          @click="toggleNotifPopover"
          type="button"
          class="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200/80 flex items-center justify-center text-slate-600 transition-all cursor-pointer active:scale-95"
          title="Notifikasi Kolaborasi & Usahatani"
        >
          <Bell :size="16" />
          <span
            v-if="unreadCount > 0"
            class="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center animate-pulse shadow-xs"
          >
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </span>
        </button>

        <!-- Notification Popover -->
        <div
          v-if="isNotifOpen"
          class="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 w-auto sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-xl z-50 p-4 space-y-3 animate-in fade-in"
        >
          <div class="flex items-center justify-between border-b border-slate-100 pb-2.5 gap-2">
            <div class="flex items-center gap-1.5">
              <h4 class="text-xs font-bold text-slate-800">Notifikasi</h4>
              <span
                v-if="unreadCount > 0"
                class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#99c30c]/20 text-[#324d1d]"
              >
                {{ unreadCount }} baru
              </span>
            </div>
            <div class="flex items-center gap-2.5">
              <button
                v-if="unreadCount > 0"
                @click="handleMarkAllRead"
                type="button"
                class="text-[10px] font-bold text-slate-500 hover:text-[#324d1d] hover:underline cursor-pointer"
              >
                Tandai dibaca
              </button>
              <button
                @click="loadNotifications"
                type="button"
                class="text-[10px] font-bold text-[#324d1d] hover:underline cursor-pointer"
              >
                Segarkan
              </button>
            </div>
          </div>

          <!-- List Notifikasi -->
          <div v-if="notifications.length === 0" class="text-center py-6 space-y-1">
            <p class="text-xs font-bold text-slate-700">Belum Ada Notifikasi</p>
            <p class="text-[11px] text-slate-400">Aktivitas lahan, kolaborasi, dan layanan akan muncul di sini.</p>
          </div>

          <div v-else class="space-y-2 max-h-80 overflow-y-auto pr-1">
            <div
              v-for="notif in visibleNotifications"
              :key="notif.id"
              @click="handleNotificationClick(notif)"
              role="button"
              tabindex="0"
              @keydown.enter="handleNotificationClick(notif)"
              class="p-3.5 rounded-2xl border shadow-2xs space-y-1.5 transition-all cursor-pointer group"
              :class="
                isNotifUnread(notif)
                  ? 'bg-[#fff2d9] border-amber-300/70 hover:border-[#324d1d]'
                  : 'bg-slate-50/80 border-slate-200/80 hover:border-[#324d1d]/60 hover:bg-[#fff2d9]/40'
              "
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span
                    v-if="isNotifUnread(notif)"
                    class="w-2 h-2 rounded-full bg-[#324d1d] shrink-0"
                    title="Belum dibaca"
                  ></span>
                  <span
                    class="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-[#99c30c]/25 text-[#324d1d] shrink-0"
                  >
                    {{ getNotifBadgeLabel(notif.type) }}
                  </span>
                  <h5 class="text-xs font-bold text-slate-800 truncate group-hover:text-[#324d1d]">
                    {{ cleanNotificationTitle(notif.title) }}
                  </h5>
                </div>
                <ArrowUpRight :size="13" class="text-slate-400 group-hover:text-[#324d1d] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>

              <p class="text-[11px] text-slate-600 leading-snug">
                {{ notif.message }}
              </p>

              <!-- Tombol Respon jika Status PENDING -->
              <div v-if="notif.status === 'PENDING'" class="flex items-center gap-2 pt-2 border-t border-amber-200/60 mt-1.5" @click.stop>
                <button
                  @click="handleRespondInvite(notif.id, 'ACCEPT')"
                  :disabled="isResponding === notif.id"
                  class="flex-1 bg-[#324d1d]/90 hover:bg-[#324d1d] text-white font-bold text-xs py-1.5 px-3 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Loader2 v-if="isResponding === notif.id" :size="12" class="animate-spin" />
                  <span v-else class="flex items-center gap-1"><Check :size="12" /> Terima ({{ notif.share_percentage }}%)</span>
                </button>
                <button
                  @click="handleRespondInvite(notif.id, 'REJECT')"
                  :disabled="isResponding === notif.id"
                  class="py-1.5 px-3 rounded-xl border border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 font-bold text-xs transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  Tolak
                </button>
              </div>

              <!-- Status Info & Target Hint -->
              <div v-else class="flex items-center justify-between pt-1 text-[10px]">
                <span v-if="notif.status === 'RESOLVED_ACCEPTED'" class="font-bold text-[#324d1d]">
                  Undangan diterima
                </span>
                <span v-else-if="notif.status === 'RESOLVED_REJECTED'" class="font-bold text-slate-400">
                  Undangan ditolak
                </span>
                <span v-else class="font-semibold text-slate-400">
                  {{ formatNotifTime(notif.created_at) }}
                </span>

                <span class="font-bold text-[#324d1d] group-hover:underline">
                  {{ getNotifActionLabel(notif) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Footer: Lihat Selengkapnya -->
          <div class="pt-2 border-t border-slate-100">
            <button
              @click="goToAllNotifications"
              type="button"
              class="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-[#99c30c]/15 text-[#324d1d] font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Lihat Selengkapnya ({{ notifications.length }})</span>
              <ArrowUpRight :size="13" />
            </button>
          </div>
        </div>
      </div>

      <!-- Quick User Info Badge -->
      <router-link
        to="/profil"
        class="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-all"
        title="Lihat Profil Usahatani"
      >
        <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-[#99c30c] shadow-2xs bg-[#99c30c]/10 flex items-center justify-center shrink-0">
          <img
            :src="currentPersona.customAvatar || (currentPersona.avatar.endsWith('/icons/petani.svg') ? farmer : currentPersona.avatar)"
            alt="Avatar petani"
            class="w-full h-full object-cover"
          />
        </div>
        <div class="text-left hidden sm:block">
          <p class="text-xs font-bold text-slate-800 leading-tight">{{ currentPersona.name }}</p>
          <p class="text-[10px] font-semibold text-[#324d1d]">@{{ currentPersona.username }} • {{ currentPersona.badge }}</p>
        </div>
      </router-link>
    </div>
    </div><!-- end Row 1 -->

    <!-- Row 2: Submenu Tabs (hanya muncul di /rencana, mobile only) -->
    <div
      v-if="isRencanaPage"
      class="sm:hidden border-t border-slate-100 bg-white grid grid-cols-3"
    >
      <SubTabButton
        type="button"
        @click="navigateRencanaTab('rencana')"
        :active="!isKontrolTab && !isHistoriTab"
        label="Rencana"
      />

      <SubTabButton
        type="button"
        @click="navigateRencanaTab('kontrol')"
        :active="isKontrolTab"
        label="Kontrol"
      />

      <SubTabButton
        type="button"
        @click="navigateRencanaTab('histori')"
        :active="isHistoriTab"
        label="Histori"
      />
    </div><!-- end Row 2 -->
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserState, syncUserProfile } from '@/services/userState';
import { useFarmlandState } from '@/composables/useFarmlandState';
import { api, CollabNotification } from '@/services/api';
import { showSuccess, showError } from '@/utils/swal';
import { detectRealLocation } from '@/utils/locationHelper';
import { Bell, Check, Loader2, ShieldCheck, ArrowUpRight } from 'lucide-vue-next';
import SubTabButton from '@/components/nav/SubTabButton.vue';
import farmer from '@/assets/icons/download.jpg';

const route = useRoute();
const router = useRouter();
const { currentUserId, currentPersona, isAdmin } = useUserState();
const { globalFarmlands, activeFarmId, loadGlobalFarmlands, setActiveFarmId } = useFarmlandState();

const isDashboardPage = computed(() => {
  return route.path === '/' || route.path === '/monitoring';
});

const isRencanaPage = computed(() => route.path === '/rencana');
const isKontrolTab = computed(() =>
  route.path === '/rencana' && (route.query.tab === 'kontrol' || route.query.tab === 'ceklis')
);
const isHistoriTab = computed(() =>
  route.path === '/rencana' && route.query.tab === 'histori'
);

const navigateRencanaTab = (tab: 'rencana' | 'kontrol' | 'histori') => {
  // Hanya dispatch event — RencanaTaniView.setTopTab akan handle router.replace
  window.dispatchEvent(new CustomEvent('agribuddy:rencana-tab', { detail: { tab } }));
};

const isNotifOpen = ref(false);
const notifContainerRef = ref<HTMLElement | null>(null);
const notifications = ref<any[]>([]);
const locallyReadIds = ref<Set<string>>(new Set());

const loadLocallyReadIds = () => {
  try {
    const raw = localStorage.getItem(`agribuddy_read_notifs_${currentUserId.value}`);
    locallyReadIds.value = new Set(raw ? JSON.parse(raw) : []);
  } catch {
    locallyReadIds.value = new Set();
  }
};

const saveLocallyReadIds = () => {
  try {
    localStorage.setItem(
      `agribuddy_read_notifs_${currentUserId.value}`,
      JSON.stringify(Array.from(locallyReadIds.value))
    );
  } catch {
    // ignore
  }
};

const isNotifUnread = (notif: any) => {
  if (!notif) return false;
  if (locallyReadIds.value.has(notif.id) || notif.is_read) return false;
  return true;
};

const unreadCount = computed(() => {
  return notifications.value.filter((n) => isNotifUnread(n)).length;
});

const visibleNotifications = computed(() => {
  return notifications.value.slice(0, 10);
});

const goToAllNotifications = () => {
  isNotifOpen.value = false;
  router.push('/notifikasi');
};

const toggleNotifPopover = () => {
  isNotifOpen.value = !isNotifOpen.value;
  if (isNotifOpen.value) {
    loadNotifications();
  }
};

const getNotifBadgeLabel = (type?: string) => {
  switch (type) {
    case 'COLLAB_INVITE':
      return 'UNDANGAN';
    case 'COLLAB_RESPONSE':
      return 'KOLABORASI';
    case 'LOW_STOCK':
      return 'STOK MENIPIS';
    case 'FARM_PHASE':
      return 'FASE TANAM';
    case 'HARVEST_COMPLETED':
      return 'PANEN SELESAI';
    case 'SERVICE_PUBLISHED':
      return 'LAYANAN';
    case 'ORDER_RECEIVED':
    case 'ORDER_STATUS':
      return 'PESANAN';
    default:
      return 'INFO';
  }
};

const resolveNotificationRoute = (notif: any): string => {
  if (notif.target_url) return notif.target_url;
  const t = (notif.type || '').toUpperCase();
  if (t === 'HARVEST_COMPLETED' || t === 'RAB_HISTORY') return '/rencana?tab=histori';
  if (t === 'COLLAB_INVITE' || t === 'COLLAB_RESPONSE' || t === 'FARM_PHASE' || notif.farm_id) {
    return notif.farm_id ? `/rencana?tab=kontrol&farm_id=${notif.farm_id}` : '/rencana?tab=kontrol';
  }
  if (t === 'LOW_STOCK' || t === 'INVENTORY') return '/buku-tani';
  if (t === 'SERVICE_PUBLISHED' || t === 'ORDER_RECEIVED' || t === 'ORDER_STATUS' || t === 'PRODUCT_DISCUSSION') {
    return '/layanan';
  }
  return '/';
};

const getNotifActionLabel = (notif: any): string => {
  const target = resolveNotificationRoute(notif);
  if (target.includes('tab=histori')) return 'Buka Histori →';
  if (target.includes('tab=kontrol')) return 'Buka Kontrol Lahan →';
  if (target.startsWith('/buku-tani')) return 'Buka Buku Tani →';
  if (target.startsWith('/layanan')) return 'Buka Layanan →';
  return 'Lihat Halaman →';
};

const formatNotifTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const handleNotificationClick = async (notif: any) => {
  // Tandai sudah dibaca
  notif.is_read = true;
  locallyReadIds.value.add(notif.id);
  locallyReadIds.value = new Set(locallyReadIds.value);
  saveLocallyReadIds();

  if (!String(notif.id).startsWith('sys_')) {
    api.markCollabNotificationRead(notif.id).catch(() => {});
  }

  // Tutup popover dan arahkan ke halaman tujuan
  isNotifOpen.value = false;
  const targetRoute = resolveNotificationRoute(notif);
  await router.push(targetRoute);
};

const handleMarkAllRead = async () => {
  for (const n of notifications.value) {
    n.is_read = true;
    locallyReadIds.value.add(n.id);
  }
  locallyReadIds.value = new Set(locallyReadIds.value);
  saveLocallyReadIds();
  try {
    await api.markAllNotificationsRead(currentUserId.value);
  } catch {
    // ignore
  }
};

const handleClickOutsideNotif = (e: MouseEvent) => {
  if (isNotifOpen.value && notifContainerRef.value && !notifContainerRef.value.contains(e.target as Node)) {
    isNotifOpen.value = false;
  }
};

const cleanNotificationTitle = (title: string = '') => {
  return (title || '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[👤🛒💬✅🔔🌾🚜💧🏪🚚]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
};
const isResponding = ref<string | null>(null);

const loadNotifications = async () => {
  try {
    const listA = await api.getCollabNotifications(currentUserId.value).catch(() => []);
    notifications.value = (listA || []).map((c: any) => ({
      ...c,
      id: c.id,
      title: c.title,
      message: c.message,
      type: c.type || 'INFO',
      status: c.status || 'INFO',
      share_percentage: c.share_percentage,
      farm_id: c.farm_id,
      target_url: c.target_url,
      is_read: c.is_read || locallyReadIds.value.has(c.id),
      created_at: c.created_at || ''
    }));
  } catch (e) {
    console.error('Error loading notifications:', e);
  }
};

const handleRespondInvite = async (notifId: string, action: 'ACCEPT' | 'REJECT') => {
  try {
    isResponding.value = notifId;
    const res = await api.respondCollabNotification(notifId, action);
    showSuccess('Respon Terkirim', res.message || 'Status undangan berhasil diperbarui.');
    await loadNotifications();
    // Dispatch custom event agar view lahan yang sedang terbuka otomatis me-reload data
    window.dispatchEvent(new CustomEvent('agribuddy:refresh-farmlands'));
  } catch (err: any) {
    showError('Gagal Memproses', err.message || 'Gagal memproses respon kolaborasi');
  } finally {
    isResponding.value = null;
  }
};

let pollInterval: any = null;

const syncRealUserLocation = async () => {
  if (isAdmin.value || !currentUserId.value) return;
  const sessionKey = `agribuddy_loc_synced_${currentUserId.value}`;
  if (sessionStorage.getItem(sessionKey)) return;
  try {
    const prof = await api.getProfile();
    const curVillage = (prof.village || '').trim();
    const isDefaultPlaceholder =
      !curVillage ||
      curVillage.toLowerCase().includes('sukamaju') ||
      curVillage.toLowerCase() === 'belum diatur';

    if (isDefaultPlaceholder || !prof.district || !prof.subdistrict) {
      const loc = await detectRealLocation(6000);
      if (loc?.label) {
        await api.updateProfile({
          address: loc.address || prof.address || '',
          province: loc.province || prof.province || '',
          city: loc.city || prof.city || '',
          district: loc.district || prof.district || '',
          subdistrict: loc.subdistrict || prof.subdistrict || '',
          village: loc.label,
          latitude: loc.lat,
          longitude: loc.lon,
        });
        sessionStorage.setItem(sessionKey, '1');
      }
    } else {
      sessionStorage.setItem(sessionKey, '1');
    }
  } catch {
    // ignore silent location sync error
  }
};

onMounted(() => {
  loadLocallyReadIds();
  syncUserProfile();
  syncRealUserLocation();
  loadNotifications();
  loadGlobalFarmlands(currentUserId.value);
  // Poll notifikasi setiap 8 detik
  pollInterval = setInterval(loadNotifications, 8000);
  window.addEventListener('agribuddy:refresh-farmlands', onRefreshFarmlands);
  window.addEventListener('agribuddy:notifications-updated', onNotificationsUpdated);
  document.addEventListener('click', handleClickOutsideNotif);
});

const onNotificationsUpdated = () => {
  loadLocallyReadIds();
  loadNotifications();
};

watch(currentUserId, (newId) => {
  if (newId) {
    loadLocallyReadIds();
    syncUserProfile(newId);
    loadGlobalFarmlands(newId);
    loadNotifications();
  }
});

const onRefreshFarmlands = () => {
  loadGlobalFarmlands(currentUserId.value);
};

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval);
  window.removeEventListener('agribuddy:refresh-farmlands', onRefreshFarmlands);
  window.removeEventListener('agribuddy:notifications-updated', onNotificationsUpdated);
  document.removeEventListener('click', handleClickOutsideNotif);
});

const currentSectionName = computed(() => {
  const p = route.path;
  if (p === '/' || p.startsWith('/monitoring')) return 'Monitoring Usahatani';
  if (p === '/rencana') return 'Kelola Lahan';
  if (p === '/dokter') return 'Agri AI';
  if (p === '/buku-tani' || p === '/inventaris' || p === '/lumbung') return 'Buku Tani';
  if (p === '/layanan' || p === '/katalog') return 'Direktori Layanan';
  if (p === '/profil') return 'Profil Usahatani';
  if (p === '/notifikasi') return 'Notifikasi';
  if (p === '/admin-space') return 'Ruang Administrator';
  return 'Dashboard';
});

const currentPageTitle = computed(() => {
  const p = route.path;
  if (p === '/' || p.startsWith('/monitoring')) return 'Monitoring Sawah, Cuaca & Irigasi Cerdas';
  if (p === '/rencana') {
    if (route.query.tab === 'histori') return 'Pemantauan Histori & Unduh Laporan Usahatani';
    return (route.query.tab === 'kontrol' || route.query.tab === 'ceklis')
      ? 'Kontrol Tanam & Modal Usahatani'
      : 'Rencana Tanam & Estimasi Anggaran (RAB)';
  }
  if (p === '/dokter') return 'Agri AI — Asisten Agronomi & Fitopatologi Cerdas';
  if (p === '/buku-tani' || p === '/inventaris' || p === '/lumbung') return 'Buku Tani — Manajemen Stok & Lumbung Panen';
  if (p === '/layanan' || p === '/katalog') return 'Direktori Layanan Mekanisasi & Saprotan Tani';
  if (p === '/profil') return 'Identitas Petani & Pengaturan Usahatani';
  if (p === '/notifikasi') return 'Pusat Notifikasi & Aktivitas Usahatani';
  if (p === '/admin-space') return 'Ruang Administrator AgriBuddy';
  return 'AgriBuddy Smart Farming';
});

const mobilePageTitle = computed(() => {
  const p = route.path;
  if (p === '/' || p.startsWith('/monitoring')) return 'Monitoring Sawah';
  if (p === '/rencana') {
    if (route.query.tab === 'histori') return 'Histori & Laporan';
    return (route.query.tab === 'kontrol' || route.query.tab === 'ceklis')
      ? 'Kontrol Tanam'
      : 'Rencana Tanam';
  }
  if (p === '/dokter') return 'Agri AI';
  if (p === '/buku-tani' || p === '/inventaris' || p === '/lumbung') return 'Buku Tani';
  if (p === '/layanan' || p === '/katalog') return 'Direktori Layanan';
  if (p === '/profil') return 'Profil Saya';
  if (p === '/notifikasi') return 'Notifikasi';
  if (p === '/admin-space') return 'Ruang Admin';
  return 'AgriBuddy';
});
</script>

<template>
  <PageLayout variant="wide">
    <!-- Header Banner -->
    <PageBanner
      badge="Pusat Informasi & Aktivitas"
      title="Pusat Notifikasi Usahatani"
      description="Pantau seluruh riwayat notifikasi kolaborasi lahan, pengingat fase budidaya, stok saprotan menipis, laporan panen, dan aktivitas layanan Anda."
    >
      <div class="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          v-if="unreadCount > 0"
          @click="handleMarkAllRead"
          type="button"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#99c30c] hover:bg-[#8ab00a] text-[#1a2b0d] font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
        >
          <CheckCheck :size="15" />
          <span>Tandai Semua Dibaca ({{ unreadCount }})</span>
        </button>

        <button
          @click="loadNotifications"
          :disabled="loading"
          type="button"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs transition-all active:scale-95 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw :size="14" :class="loading ? 'animate-spin' : ''" />
          <span>Segarkan</span>
        </button>
      </div>
    </PageBanner>

    <!-- Filter Pills -->
    <div class="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      <button
        v-for="tab in filterTabs"
        :key="tab.key"
        @click="activeFilter = tab.key"
        type="button"
        class="px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
        :class="
          activeFilter === tab.key
            ? 'bg-[#324d1d] text-white shadow-sm'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
        "
      >
        <span>{{ tab.label }}</span>
        <span
          class="text-[10px] px-1.5 py-0.2 rounded-full"
          :class="
            activeFilter === tab.key
              ? 'bg-[#99c30c]/30 text-white'
              : 'bg-slate-100 text-slate-500'
          "
        >
          {{ tab.count }}
        </span>
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading && notifications.length === 0" class="py-16 text-center">
      <div class="inline-block w-8 h-8 border-4 border-[#99c30c]/30 border-t-[#324d1d] rounded-full animate-spin"></div>
      <p class="text-xs font-bold text-slate-500 mt-2">Memuat daftar notifikasi...</p>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredNotifications.length === 0"
      class="bg-white border border-dashed border-slate-300 rounded-3xl p-12 text-center space-y-2"
    >
      <Bell :size="28" class="mx-auto text-slate-300" />
      <h3 class="text-sm font-bold text-slate-800">Tidak Ada Notifikasi</h3>
      <p class="text-xs text-slate-500 max-w-md mx-auto">
        {{
          activeFilter === 'UNREAD'
            ? 'Semua notifikasi Anda sudah dibaca.'
            : 'Belum ada notifikasi pada kategori ini.'
        }}
      </p>
    </div>

    <!-- Full Notifications List -->
    <div v-else class="space-y-3">
      <div
        v-for="notif in filteredNotifications"
        :key="notif.id"
        @click="handleNotificationClick(notif)"
        role="button"
        tabindex="0"
        @keydown.enter="handleNotificationClick(notif)"
        class="p-4 sm:p-5 rounded-3xl border shadow-2xs transition-all cursor-pointer group space-y-2"
        :class="
          isNotifUnread(notif)
            ? 'bg-[#fff2d9] border-amber-300/80 hover:border-[#324d1d]'
            : 'bg-white border-slate-200/90 hover:border-[#324d1d]/60 hover:bg-[#fff2d9]/30'
        "
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2 flex-wrap min-w-0">
            <span
              v-if="isNotifUnread(notif)"
              class="w-2.5 h-2.5 rounded-full bg-[#324d1d] shrink-0"
              title="Belum dibaca"
            ></span>
            <span
              class="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-lg bg-[#99c30c]/25 text-[#324d1d] shrink-0"
            >
              {{ getNotifBadgeLabel(notif.type) }}
            </span>
            <h4 class="text-sm font-bold text-slate-800 group-hover:text-[#324d1d] transition-colors">
              {{ cleanNotificationTitle(notif.title) }}
            </h4>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <span class="text-[11px] font-semibold text-slate-400 hidden sm:inline">
              {{ formatNotifTime(notif.created_at) }}
            </span>
            <ArrowUpRight
              :size="15"
              class="text-slate-400 group-hover:text-[#324d1d] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        </div>

        <p class="text-xs text-slate-600 leading-relaxed">
          {{ notif.message }}
        </p>

        <!-- Action buttons for PENDING collaboration invites -->
        <div
          v-if="notif.status === 'PENDING'"
          class="flex items-center gap-2 pt-2.5 border-t border-amber-200/60"
          @click.stop
        >
          <button
            @click="handleRespondInvite(notif.id, 'ACCEPT')"
            :disabled="isResponding === notif.id"
            class="bg-[#324d1d]/90 hover:bg-[#324d1d] text-white font-bold text-xs py-2 px-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Loader2 v-if="isResponding === notif.id" :size="13" class="animate-spin" />
            <span v-else class="flex items-center gap-1"><Check :size="13" /> Terima ({{ notif.share_percentage }}%)</span>
          </button>
          <button
            @click="handleRespondInvite(notif.id, 'REJECT')"
            :disabled="isResponding === notif.id"
            class="py-2 px-4 rounded-xl border border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 font-bold text-xs transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          >
            Tolak
          </button>
        </div>

        <!-- Bottom Meta & Direct Navigation Cue -->
        <div v-else class="flex items-center justify-between pt-1.5 text-[11px]">
          <div class="flex items-center gap-2">
            <span v-if="notif.status === 'RESOLVED_ACCEPTED'" class="font-bold text-[#324d1d]">
              Undangan diterima
            </span>
            <span v-else-if="notif.status === 'RESOLVED_REJECTED'" class="font-bold text-slate-400">
              Undangan ditolak
            </span>
            <span v-else class="font-semibold text-slate-400 sm:hidden">
              {{ formatNotifTime(notif.created_at) }}
            </span>
          </div>

          <span class="font-bold text-[#324d1d] group-hover:underline">
            {{ getNotifActionLabel(notif) }}
          </span>
        </div>
      </div>
    </div>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '@/services/api';
import { useUserState } from '@/services/userState';
import { showSuccess, showError } from '@/utils/swal';
import { Bell, Check, CheckCheck, RefreshCw, ArrowUpRight, Loader2 } from 'lucide-vue-next';
import PageLayout from '@/components/layout/PageLayout.vue';
import PageBanner from '@/components/ui/PageBanner.vue';

const router = useRouter();
const { currentUserId } = useUserState();

const notifications = ref<any[]>([]);
const loading = ref(false);
const isResponding = ref<string | null>(null);
const activeFilter = ref<'ALL' | 'UNREAD' | 'COLLAB' | 'FARM' | 'OTHER'>('ALL');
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

const unreadCount = computed(() => notifications.value.filter((n) => isNotifUnread(n)).length);

const isCollabType = (t?: string) => t === 'COLLAB_INVITE' || t === 'COLLAB_RESPONSE';
const isFarmType = (t?: string) => t === 'FARM_PHASE' || t === 'HARVEST_COMPLETED' || t === 'RAB_HISTORY';

const filterTabs = computed(() => [
  { key: 'ALL' as const, label: 'Semua', count: notifications.value.length },
  { key: 'UNREAD' as const, label: 'Belum Dibaca', count: unreadCount.value },
  {
    key: 'COLLAB' as const,
    label: 'Kolaborasi',
    count: notifications.value.filter((n) => isCollabType(n.type)).length,
  },
  {
    key: 'FARM' as const,
    label: 'Lahan & Panen',
    count: notifications.value.filter((n) => isFarmType(n.type)).length,
  },
  {
    key: 'OTHER' as const,
    label: 'Stok & Layanan',
    count: notifications.value.filter((n) => !isCollabType(n.type) && !isFarmType(n.type)).length,
  },
]);

const filteredNotifications = computed(() => {
  if (activeFilter.value === 'UNREAD') return notifications.value.filter((n) => isNotifUnread(n));
  if (activeFilter.value === 'COLLAB') return notifications.value.filter((n) => isCollabType(n.type));
  if (activeFilter.value === 'FARM') return notifications.value.filter((n) => isFarmType(n.type));
  if (activeFilter.value === 'OTHER') {
    return notifications.value.filter((n) => !isCollabType(n.type) && !isFarmType(n.type));
  }
  return notifications.value;
});

const cleanNotificationTitle = (title: string = '') => {
  return (title || '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[👤🛒💬✅🔔🌾🚜💧🏪🚚]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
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
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const loadNotifications = async () => {
  loading.value = true;
  try {
    loadLocallyReadIds();
    const list = await api.getCollabNotifications(currentUserId.value).catch(() => []);
    notifications.value = (list || []).map((c: any) => ({
      ...c,
      type: c.type || 'INFO',
      status: c.status || 'INFO',
      is_read: c.is_read || locallyReadIds.value.has(c.id),
    }));
  } catch (err) {
    console.error('Error loading notifications:', err);
  } finally {
    loading.value = false;
  }
};

const handleNotificationClick = async (notif: any) => {
  notif.is_read = true;
  locallyReadIds.value.add(notif.id);
  locallyReadIds.value = new Set(locallyReadIds.value);
  saveLocallyReadIds();

  if (!String(notif.id).startsWith('sys_')) {
    api.markCollabNotificationRead(notif.id).catch(() => {});
  }
  window.dispatchEvent(new CustomEvent('agribuddy:notifications-updated'));
  await router.push(resolveNotificationRoute(notif));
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
  window.dispatchEvent(new CustomEvent('agribuddy:notifications-updated'));
};

const handleRespondInvite = async (notifId: string, action: 'ACCEPT' | 'REJECT') => {
  try {
    isResponding.value = notifId;
    const res = await api.respondCollabNotification(notifId, action);
    await loadNotifications();
    window.dispatchEvent(new CustomEvent('agribuddy:refresh-farmlands'));
    window.dispatchEvent(new CustomEvent('agribuddy:notifications-updated'));
    showSuccess('Respon Terkirim', res.message || 'Status undangan kolaborasi diperbarui.');
  } catch (err: any) {
    showError('Gagal Memproses', err.message || 'Gagal memproses respon kolaborasi');
  } finally {
    isResponding.value = null;
  }
};

watch(currentUserId, () => {
  loadNotifications();
});

onMounted(() => {
  loadNotifications();
});
</script>

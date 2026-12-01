import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserState } from '@/services/userState'

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'Login', component: () => import('@/views/LoginView.vue') },
  { path: '/backoffice', name: 'Backoffice', component: () => import('@/views/BackofficeView.vue') },
  { path: '/admin', redirect: '/backoffice' },
  { path: '/admin-space', name: 'AdminSpace', component: () => import('@/views/AdminSpaceView.vue') },

  // 1. Menu Utama: Monitoring Sawah & Cuaca (Beranda Utama)
  { path: '/', name: 'Monitoring', component: () => import('@/views/MonitoringView.vue') },
  { path: '/monitoring', redirect: '/' },

  // 2. Rencana Tani AI (Smart Farm Planner & Biaya Modal)
  { path: '/rencana', name: 'RencanaTani', component: () => import('@/views/RencanaTaniView.vue') },

  // 3. Agri AI (Asisten Cerdas & Fitopatologi via Gemini)
  { path: '/dokter', name: 'AgriAI', component: () => import('@/views/DokterTaniView.vue') },

  // 4. Buku Tani (Inventaris Saprotan & Lumbung Panen)
  { path: '/buku-tani', name: 'BukuTani', component: () => import('@/views/BukuTaniView.vue') },
  { path: '/inventaris', redirect: '/buku-tani' },
  { path: '/lumbung', redirect: '/buku-tani' },

  // 5. Direktori Layanan & Mitra Ekosistem (Kontak Langsung via WhatsApp)
  { path: '/layanan', name: 'Layanan', component: () => import('@/views/KatalogView.vue') },
  { path: '/katalog', redirect: '/layanan' },

  // 6. Profil Petani Mandiri
  { path: '/profil', name: 'Profil', component: () => import('@/views/ProfilView.vue') },

  // 7. Pusat Notifikasi Lengkap
  { path: '/notifikasi', name: 'Notifikasi', component: () => import('@/views/NotifikasiView.vue') },

  // Redirect legacy paths
  { path: '/jejaring', redirect: '/' },
  { path: '/pesanan', redirect: '/layanan' },
  { path: '/transaksi', redirect: '/layanan' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

router.beforeEach((to, _from, next) => {
  const { isAuthenticated, isAdmin } = useUserState();

  // 1. Proteksi ketat Backoffice: user biasa yang sedang login dilarang mengakses /backoffice
  if (to.path.startsWith('/backoffice')) {
    if (isAuthenticated.value && !isAdmin.value) {
      next('/');
      return;
    }
    next();
    return;
  }

  // 2. Proteksi ketat Ruang Admin di sisi user: hanya ADMIN yang diizinkan
  if (to.path.startsWith('/admin-space')) {
    if (!isAuthenticated.value) {
      next('/login');
      return;
    }
    if (!isAdmin.value) {
      next('/');
      return;
    }
    next();
    return;
  }

  // 3. Proteksi halaman aplikasi standar
  if (to.path !== '/login' && !isAuthenticated.value) {
    next('/login');
  } else if (to.path === '/login' && isAuthenticated.value) {
    next(isAdmin.value ? '/admin-space' : '/');
  } else {
    next();
  }
});

export default router

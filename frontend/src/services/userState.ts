import { ref, computed } from 'vue';
import petani from '@/assets/icons/download.jpg';

const isLegacyFarmerAvatar = (avatar?: string | null) =>
  avatar === '\u{1F468}\u200D\u{1F33E}' || avatar?.endsWith('/icons/petani.svg') === true;

export type AccountType = 'ADMIN' | 'USER';

export type UserRole = 
  | 'ADMIN'
  | 'PETANI_MANDIRI' 
  | 'JASA_TRAKTOR' 
  | 'JASA_PENGAIRAN' 
  | 'JASA_CANGKUL' 
  | 'KIOS_SAPROTAN' 
  | 'PENGGILINGAN_PADI'
  | 'PETANI'
  | 'DISTRIBUTOR'
  | 'AGEN_PEMBELI';

export interface Persona {
  id: string;
  role: UserRole;
  name: string;
  username: string;
  badge: string;
  serviceCategory: string;
  entityName: string;
  location: string;
  avatar: string;
  specialties: string[];
}

export const PERSONAS: Record<string, Persona> = {
  PETANI_MANDIRI: {
    id: 'usr_petani',
    role: 'PETANI_MANDIRI',
    name: 'Pak Joko',
    username: 'pak_joko',
    badge: 'Petani Mandiri',
    serviceCategory: 'Budidaya Padi',
    entityName: 'Kelompok Tani Makmur',
    location: 'Desa Sukamaju',
    avatar: petani,
    specialties: ['Padi Inpari 32', 'Sistem Jajar Legowo', 'Petak Lahan 1.2 Ha']
  },
  JASA_TRAKTOR: {
    id: 'usr_traktor',
    role: 'JASA_TRAKTOR',
    name: 'Mas Bambang',
    username: 'bambang_traktor',
    badge: 'Sewa Traktor',
    serviceCategory: 'Jasa Olah Tanah',
    entityName: 'Bengkel & Traktor Quick Kubota',
    location: 'Desa Sukamaju Krajan',
    avatar: petani,
    specialties: ['Bajak Singkal', 'Rotavator Lahan Kering & Basah', 'Operator Handal']
  },
  JASA_PENGAIRAN: {
    id: 'usr_pengairan',
    role: 'JASA_PENGAIRAN',
    name: 'Pak Slamet',
    username: 'slamet_irigasi',
    badge: 'Jasa Pengairan',
    serviceCategory: 'Pompanisasi & Irigasi',
    entityName: 'Jasa Pompa Air Alkon 3 Inci',
    location: 'Desa Sukamaju Blok Saluran',
    avatar: petani,
    specialties: ['Pompa Alkon 3 Inci', 'Sedot Saluran Sungai', 'Pengeboran Pantek']
  },
  JASA_CANGKUL: {
    id: 'usr_cangkul',
    role: 'JASA_CANGKUL',
    name: 'Mang Udin',
    username: 'udin_cangkul',
    badge: 'Jasa Cangkul',
    serviceCategory: 'Tenaga Kerja Tani',
    entityName: 'Regu Tanam & Cangkul Galengan',
    location: 'Desa Sukamaju Girang',
    avatar: petani,
    specialties: ['Cangkul Pematang', 'Regu Tanam Borongan', 'Penyiangan Rumput']
  },
  KIOS_SAPROTAN: {
    id: 'usr_distributor',
    role: 'KIOS_SAPROTAN',
    name: 'Ibu Ratna',
    username: 'ratna_kios',
    badge: 'Kios Saprotan',
    serviceCategory: 'Penyedia Pupuk & Benih',
    entityName: 'Kios Tani Subur Makmur (KPL Resmi)',
    location: 'Pasar Tradisional Sukamaju',
    avatar: petani,
    specialties: ['Pupuk Subsidi & Non-Subsidi', 'Benih Bersertifikat', 'Bakterisida Hayati']
  },
  PENGGILINGAN_PADI: {
    id: 'usr_agen',
    role: 'PENGGILINGAN_PADI',
    name: 'Bpk. Hendra Jaya',
    username: 'gilingan_hendra',
    badge: 'Penggilingan Padi',
    serviceCategory: 'Penyerapan Gabah & Logistik',
    entityName: 'Penggilingan Padi Sri Jaya',
    location: 'Sentra Penggilingan Km 3',
    avatar: petani,
    specialties: ['Timbangan Digital Terkalibrasi', 'Armada Pick-Up Jemput Lumbung', 'Beli Tunai']
  },
  ADMIN: {
    id: 'usr_admin',
    role: 'ADMIN',
    name: 'Administrator AgriBuddy',
    username: 'admin',
    badge: 'Administrator',
    serviceCategory: 'Pengelola Ekosistem',
    entityName: 'Pusat Kendali AgriBuddy',
    location: 'Backoffice Pusat',
    avatar: petani,
    specialties: ['Manajemen Konten CMS', 'Monitoring Ekosistem', 'Broadcast & Audit Data']
  }
};

// Aliases for backwards compatibility
PERSONAS['PETANI'] = PERSONAS['PETANI_MANDIRI'];
PERSONAS['DISTRIBUTOR'] = PERSONAS['KIOS_SAPROTAN'];
PERSONAS['AGEN_PEMBELI'] = PERSONAS['PENGGILINGAN_PADI'];

const savedRole = (localStorage.getItem('agribuddy_active_role') as UserRole) || 'PETANI_MANDIRI';
const savedAuth = localStorage.getItem('agribuddy_auth');
// Default auth: Hanya bernilai true jika pengguna sudah pernah login di perangkat ini
const initialAuth = savedAuth === 'true';

const savedUserJson = localStorage.getItem('agribuddy_registered_user');
let initialRegisteredUser: any = null;
try {
  initialRegisteredUser = savedUserJson ? JSON.parse(savedUserJson) : null;
} catch {
  initialRegisteredUser = null;
}

// Bersihkan legacy shared state yang menyebabkan username dan avatar bocor ke semua akun
try {
  localStorage.removeItem('agribuddy_custom_username');
  localStorage.removeItem('agribuddy_custom_avatar');
} catch (e) {
  // ignore
}

const activeRole = ref<UserRole>(savedRole);
const registeredUser = ref<any>(initialRegisteredUser);
const isAuthenticated = ref<boolean>(initialAuth);

// State Reaktif Global untuk Avatar & Username pengguna
const userAvatars = ref<Record<string, string | null>>({});
const userUsernames = ref<Record<string, string | null>>({});
const userNames = ref<Record<string, string | null>>({});
const userLocations = ref<Record<string, string | null>>({});

export const getActiveUserId = (): string => {
  if (registeredUser.value && registeredUser.value.id) {
    return registeredUser.value.id;
  }
  return PERSONAS[activeRole.value]?.id || 'usr_petani';
};

// Sinkronisasi data profil dari server backend secara otomatis
export const syncUserProfile = async (userId?: string) => {
  try {
    const activeUid = userId || getActiveUserId();
    let rawUrl = ((import.meta as any).env?.VITE_API_URL || '').trim();
    if (rawUrl.includes('agribuddy-api.vercel.app')) {
      rawUrl = rawUrl.replace('agribuddy-api.vercel.app', 'agribuddy-xc3j.vercel.app');
    }
    if (!rawUrl) {
      rawUrl = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
        ? 'https://agribuddy-xc3j.vercel.app/api/v1'
        : 'http://127.0.0.1:8000/api/v1';
    }
    const cleanUrl = rawUrl.replace(/\/+$/, '');
    const apiUrl = cleanUrl.endsWith('/api/v1') ? cleanUrl : (cleanUrl.endsWith('/api') ? `${cleanUrl}/v1` : `${cleanUrl}/api/v1`);
    const res = await fetch(`${apiUrl}/auth/profile`, {
      headers: {
        'X-User-Id': activeUid
      }
    });
    if (res.ok) {
      const prof = await res.json();
      if (prof) {
        if (prof.full_name || prof.name) {
          const name = prof.full_name || prof.name;
          userNames.value = { ...userNames.value, [activeUid]: name };
          localStorage.setItem(`agribuddy_name_${activeUid}`, name);
          if (registeredUser.value?.id === activeUid) {
            registeredUser.value = { ...registeredUser.value, full_name: name };
            localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
          }
        }
        if (Object.prototype.hasOwnProperty.call(prof, 'avatar_url')) {
          const avatarUrl = prof.avatar_url || null;
          userAvatars.value = {
            ...userAvatars.value,
            [activeUid]: avatarUrl
          };
          if (avatarUrl) {
            localStorage.setItem(`agribuddy_avatar_${activeUid}`, avatarUrl);
          } else {
            localStorage.removeItem(`agribuddy_avatar_${activeUid}`);
          }
          if (registeredUser.value?.id === activeUid) {
            registeredUser.value = { ...registeredUser.value, avatar_url: avatarUrl || undefined };
            localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
          }
        }
        if (prof.username) {
          userUsernames.value = {
            ...userUsernames.value,
            [activeUid]: prof.username
          };
          localStorage.setItem(`agribuddy_username_${activeUid}`, prof.username);
        }
        if (prof.village) {
          userLocations.value = {
            ...userLocations.value,
            [activeUid]: prof.village
          };
          localStorage.setItem(`agribuddy_location_${activeUid}`, prof.village);
          if (registeredUser.value?.id === activeUid) {
            registeredUser.value = { ...registeredUser.value, village: prof.village };
            localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
          }
        }
        return prof;
      }
    }
  } catch (err) {
    console.warn('Gagal menyinkronkan profil pengguna dari server:', err);
  }
};

// Panggil sinkronisasi awal saat script dimuat di browser
if (typeof window !== 'undefined') {
  syncUserProfile();
}

export const useUserState = () => {
  const currentPersona = computed(() => {
    if (registeredUser.value) {
      const u = registeredUser.value;
      const userName = userNames.value[u.id]
        || localStorage.getItem(`agribuddy_name_${u.id}`)
        || u.full_name
        || u.name;
      const userCustomAvatar = userAvatars.value[u.id] !== undefined 
        ? userAvatars.value[u.id] 
        : (localStorage.getItem(`agribuddy_avatar_${u.id}`) || u.avatar_url || null);
      const userCustomUsername = userUsernames.value[u.id] !== undefined
        ? userUsernames.value[u.id]
        : (localStorage.getItem(`agribuddy_username_${u.id}`) || u.username || (u.full_name ? u.full_name.toLowerCase().replace(/\s+/g, '_') : 'petani'));
      return {
        id: u.id,
        role: (u.role || 'PETANI_MANDIRI') as UserRole,
        name: userName,
        username: userCustomUsername,
        badge: u.category_badge || u.role_label || 'Petani Mandiri',
        serviceCategory: u.commodity || 'Budidaya Pertanian',
        entityName: userLocations.value[u.id] || localStorage.getItem(`agribuddy_location_${u.id}`) || u.village || 'Lokasi belum diatur',
        location: userLocations.value[u.id] || localStorage.getItem(`agribuddy_location_${u.id}`) || u.village || 'Lokasi belum diatur',
        avatar: !u.avatar || isLegacyFarmerAvatar(u.avatar) ? petani : u.avatar,
        specialties: [u.commodity || 'Padi Inpari 32', `${u.land_size_ha || 1} Ha`],
        customAvatar: userCustomAvatar
      };
    }
    const base = PERSONAS[activeRole.value] || PERSONAS['PETANI_MANDIRI'];
    const personaAvatar = userAvatars.value[base.id] !== undefined
      ? userAvatars.value[base.id]
      : (localStorage.getItem(`agribuddy_avatar_${base.id}`) || null);
    const personaUsername = userUsernames.value[base.id] !== undefined
      ? userUsernames.value[base.id]
      : (localStorage.getItem(`agribuddy_username_${base.id}`) || base.username);
    const personaName = userNames.value[base.id]
      || localStorage.getItem(`agribuddy_name_${base.id}`)
      || base.name;
    const personaLocation = userLocations.value[base.id]
      || localStorage.getItem(`agribuddy_location_${base.id}`)
      || base.location;
    return {
      ...base,
      name: personaName,
      username: personaUsername,
      location: personaLocation,
      customAvatar: personaAvatar
    };
  });

  const currentUserId = computed(() => currentPersona.value.id);
  const customAvatar = computed(() => currentPersona.value.customAvatar);
  const customUsername = computed(() => currentPersona.value.username);

  const accountType = computed<AccountType>(() => {
    if (
      activeRole.value === 'ADMIN' ||
      registeredUser.value?.role === 'ADMIN' ||
      registeredUser.value?.account_type === 'ADMIN'
    ) {
      return 'ADMIN';
    }
    return 'USER';
  });

  const isAdmin = computed<boolean>(() => isAuthenticated.value && accountType.value === 'ADMIN');
  
  const setCustomAvatar = (avatarDataUrl: string | null) => {
    const uid = currentUserId.value;
    userAvatars.value = {
      ...userAvatars.value,
      [uid]: avatarDataUrl
    };
    if (avatarDataUrl) {
      localStorage.setItem(`agribuddy_avatar_${uid}`, avatarDataUrl);
      if (registeredUser.value) {
        registeredUser.value = { ...registeredUser.value, avatar_url: avatarDataUrl };
        localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
      }
    } else {
      localStorage.removeItem(`agribuddy_avatar_${uid}`);
      if (registeredUser.value) {
        registeredUser.value = { ...registeredUser.value, avatar_url: undefined };
        localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
      }
    }
    window.dispatchEvent(new CustomEvent('agribuddy:avatar-updated', { detail: { userId: uid, avatar: avatarDataUrl } }));
  };

  const setCustomUsername = (username: string | null) => {
    const uid = currentUserId.value;
    const clean = username ? username.trim().replace(/^@/, '').toLowerCase() : null;
    userUsernames.value = {
      ...userUsernames.value,
      [uid]: clean
    };
    if (clean) {
      localStorage.setItem(`agribuddy_username_${uid}`, clean);
      if (registeredUser.value) {
        registeredUser.value = { ...registeredUser.value, username: clean };
        localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
      }
    } else {
      localStorage.removeItem(`agribuddy_username_${uid}`);
    }
  };

  const setCustomName = (name: string) => {
    const clean = name.trim();
    if (!clean) return;

    const uid = currentUserId.value;
    userNames.value = { ...userNames.value, [uid]: clean };
    localStorage.setItem(`agribuddy_name_${uid}`, clean);
    if (registeredUser.value) {
      registeredUser.value = { ...registeredUser.value, full_name: clean };
      localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
    }
  };

  const setCustomLocation = (location: string) => {
    const clean = location.trim();
    if (!clean) return;

    const uid = currentUserId.value;
    userLocations.value = { ...userLocations.value, [uid]: clean };
    localStorage.setItem(`agribuddy_location_${uid}`, clean);
    if (registeredUser.value) {
      registeredUser.value = { ...registeredUser.value, village: clean };
      localStorage.setItem('agribuddy_registered_user', JSON.stringify(registeredUser.value));
    }
  };

  const clearAdminTokens = () => {
    localStorage.removeItem('agribuddy_admin_token');
    localStorage.removeItem('agribuddy_admin_user');
  };

  const setRole = (role: UserRole) => {
    if (role !== 'ADMIN') clearAdminTokens();
    registeredUser.value = null;
    localStorage.removeItem('agribuddy_registered_user');
    activeRole.value = role;
    isAuthenticated.value = true;
    localStorage.setItem('agribuddy_active_role', role);
    localStorage.setItem('agribuddy_auth', 'true');
    syncUserProfile();
  };

  const loginWithPersona = (role: UserRole) => {
    if (role !== 'ADMIN') clearAdminTokens();
    registeredUser.value = null;
    localStorage.removeItem('agribuddy_registered_user');
    activeRole.value = role;
    isAuthenticated.value = true;
    localStorage.setItem('agribuddy_active_role', role);
    localStorage.setItem('agribuddy_auth', 'true');
    syncUserProfile();
  };

  const loginAsAdmin = (adminInfo?: { username?: string; name?: string; token?: string }) => {
    const adminUser = {
      id: 'usr_admin',
      full_name: adminInfo?.name || 'Administrator AgriBuddy',
      username: adminInfo?.username || 'admin',
      phone_number: '08000000000',
      role: 'ADMIN',
      account_type: 'ADMIN',
      role_label: 'Administrator Ekosistem',
      category_badge: 'Administrator',
      village: 'Pusat Kendali AgriBuddy',
      commodity: 'Manajemen Sistem',
      land_size_ha: 0
    };
    registeredUser.value = adminUser;
    activeRole.value = 'ADMIN';
    isAuthenticated.value = true;
    localStorage.setItem('agribuddy_registered_user', JSON.stringify(adminUser));
    localStorage.setItem('agribuddy_active_role', 'ADMIN');
    localStorage.setItem('agribuddy_auth', 'true');
    localStorage.removeItem('agribuddy_active_farm_id');
    if (adminInfo?.token) {
      localStorage.setItem('agribuddy_admin_token', adminInfo.token);
      localStorage.setItem('agribuddy_admin_user', JSON.stringify({
        username: adminUser.username,
        name: adminUser.full_name,
        role: 'SUPER_ADMIN'
      }));
    }
  };

  const loginWithCustomUser = (userData: any) => {
    const isUserAdmin = userData?.role === 'ADMIN' || userData?.account_type === 'ADMIN';
    if (!isUserAdmin) {
      clearAdminTokens();
    } else if (userData.admin_token) {
      localStorage.setItem('agribuddy_admin_token', userData.admin_token);
      localStorage.setItem('agribuddy_admin_user', JSON.stringify({
        username: userData.username || 'admin',
        name: userData.full_name || 'Administrator AgriBuddy',
        role: 'SUPER_ADMIN'
      }));
    }
    registeredUser.value = userData;
    activeRole.value = (userData.role || 'PETANI_MANDIRI') as UserRole;
    isAuthenticated.value = true;
    localStorage.setItem('agribuddy_registered_user', JSON.stringify(userData));
    localStorage.setItem('agribuddy_active_role', activeRole.value);
    localStorage.setItem('agribuddy_auth', 'true');
    if (userData.username) {
      userUsernames.value = { ...userUsernames.value, [userData.id]: userData.username };
      localStorage.setItem(`agribuddy_username_${userData.id}`, userData.username);
    }
    if (Object.prototype.hasOwnProperty.call(userData, 'avatar_url')) {
      const avatarUrl = userData.avatar_url || null;
      userAvatars.value = { ...userAvatars.value, [userData.id]: avatarUrl };
      if (avatarUrl) {
        localStorage.setItem(`agribuddy_avatar_${userData.id}`, avatarUrl);
      } else {
        localStorage.removeItem(`agribuddy_avatar_${userData.id}`);
      }
    }
    // Jika akun memiliki gemini_api_key dari PostgreSQL server, otomatis sinkronkan ke perangkat ini
    if (userData.gemini_api_key) {
      localStorage.setItem(`agribuddy_gemini_key_${userData.id}`, userData.gemini_api_key);
    }
  };

  const loginWithCredentials = (phoneNumber: string, pin: string) => {
    const p = phoneNumber.toLowerCase();
    if (p.includes('traktor') || p.includes('bambang') || p.includes('9876')) {
      activeRole.value = 'JASA_TRAKTOR';
    } else if (p.includes('pengairan') || p.includes('slamet') || p.includes('8811')) {
      activeRole.value = 'JASA_PENGAIRAN';
    } else if (p.includes('cangkul') || p.includes('udin') || p.includes('3344')) {
      activeRole.value = 'JASA_CANGKUL';
    } else if (p.includes('ratna') || p.includes('571') || p.includes('kios')) {
      activeRole.value = 'KIOS_SAPROTAN';
    } else if (p.includes('hendra') || p.includes('135') || p.includes('gilingan')) {
      activeRole.value = 'PENGGILINGAN_PADI';
    } else {
      activeRole.value = 'PETANI_MANDIRI';
    }
    registeredUser.value = null;
    localStorage.removeItem('agribuddy_registered_user');
    isAuthenticated.value = true;
    localStorage.setItem('agribuddy_active_role', activeRole.value);
    localStorage.setItem('agribuddy_auth', 'true');
    syncUserProfile();
    return true;
  };

  const logout = () => {
    isAuthenticated.value = false;
    registeredUser.value = null;
    activeRole.value = 'PETANI_MANDIRI';
    localStorage.setItem('agribuddy_auth', 'false');
    localStorage.removeItem('agribuddy_registered_user');
    localStorage.removeItem('agribuddy_active_role');
    localStorage.removeItem('agribuddy_custom_gemini_api_key');
    clearAdminTokens();
  };

  return {
    activeRole,
    accountType,
    isAdmin,
    registeredUser,
    isAuthenticated,
    currentPersona,
    currentUserId,
    customAvatar,
    setCustomAvatar,
    customUsername,
    setCustomUsername,
    setCustomName,
    setCustomLocation,
    setRole,
    loginWithPersona,
    loginAsAdmin,
    loginWithCustomUser,
    loginWithCredentials,
    logout,
    PERSONAS
  };
};

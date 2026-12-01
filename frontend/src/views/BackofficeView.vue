<template>
  <!-- ==================== 1. ADMIN LOGIN GATE ==================== -->
  <div
    v-if="!isAdminAuth"
    class="min-h-screen bg-gradient-to-br from-[#1b2c0f] via-[#324d1d] to-[#1a290e] flex items-center justify-center p-4"
  >
    <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
      <div class="bg-[#233814] p-7 text-white text-center relative overflow-hidden">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-white p-2.5 shadow-lg mb-3 flex items-center justify-center">
          <img src="/logo/logo-color-icon.svg" alt="AgriBuddy Logo" class="w-full h-full object-contain" />
        </div>
        <span class="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#99c30c]/20 text-[#b7e424] border border-[#99c30c]/40 px-3 py-1 rounded-full">
          <ShieldCheck :size="12" /> Backoffice CMS
        </span>
        <h1 class="text-xl font-bold mt-2.5">AgriBuddy Backoffice</h1>
        <p class="text-xs text-emerald-100/75 mt-1">
          Pusat Kendali & Manajemen Konten Ekosistem AgriBuddy
        </p>
      </div>

      <form @submit.prevent="handleAdminLogin" class="p-7 space-y-4">
        <div
          v-if="loginError"
          class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
        >
          <AlertCircle :size="15" class="shrink-0" />
          <span>{{ loginError }}</span>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1.5">Username Administrator</label>
          <input
            v-model="loginForm.username"
            type="text"
            placeholder="admin"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:border-[#324d1d] focus:ring-2 focus:ring-[#99c30c]/30"
          />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-xs font-bold text-slate-700">Passcode Akses</label>
            <span class="text-[10px] text-slate-400 font-semibold">Default: admin123</span>
          </div>
          <input
            v-model="loginForm.passcode"
            type="password"
            placeholder="Masukkan passcode administrator"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:border-[#324d1d] focus:ring-2 focus:ring-[#99c30c]/30"
          />
        </div>

        <button
          type="submit"
          :disabled="isLoggingIn"
          class="w-full py-3 rounded-xl bg-[#324d1d] hover:bg-[#263c16] text-white text-sm font-bold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Loader2 v-if="isLoggingIn" :size="16" class="animate-spin" />
          <Lock v-else :size="16" />
          <span>{{ isLoggingIn ? 'Memverifikasi...' : 'Masuk ke Backoffice' }}</span>
        </button>

        <div class="pt-3 border-t border-slate-100 text-center">
          <router-link
            to="/"
            class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#324d1d] transition-colors"
          >
            <ArrowLeft :size="14" />
            <span>Kembali ke Aplikasi Petani</span>
          </router-link>
        </div>
      </form>
    </div>
  </div>

  <!-- ==================== 2. MODERN TASK-CENTRIC BACKOFFICE SHELL ==================== -->
  <div v-else class="min-h-screen bg-[#f6f8f5] flex text-slate-800">
    <!-- Mobile Drawer Backdrop -->
    <div
      v-if="mobileMenuOpen"
      @click="mobileMenuOpen = false"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
    ></div>

    <!-- Clean 6-Menu Left Sidebar (Meta / Stripe Pattern) -->
    <aside
      class="fixed lg:sticky top-0 left-0 h-screen w-64 bg-[#1d2f11] text-slate-100 flex flex-col z-50 border-r border-white/10 shadow-xl transition-transform duration-200 shrink-0"
      :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <!-- Brand Header -->
      <div class="p-4 border-b border-white/10 flex items-center justify-between gap-2">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow">
            <img src="/logo/logo-color-icon.svg" alt="AgriBuddy" class="w-full h-full object-contain" />
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-sm text-white truncate">AgriBuddy</span>
              <span class="text-[9px] font-black uppercase bg-[#99c30c] text-[#1d2f11] px-1.5 py-0.5 rounded">Admin</span>
            </div>
            <p class="text-[10px] text-emerald-200/70 truncate">Pusat Kendali Ekosistem</p>
          </div>
        </div>
        <button @click="mobileMenuOpen = false" class="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-slate-300">
          <X :size="18" />
        </button>
      </div>

      <!-- 6 Primary Task-Centric Navigation Items -->
      <nav class="flex-1 p-3 space-y-1.5">
        <div class="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200/45">
          Menu Utama
        </div>

        <button
          v-for="mod in MAIN_MODULES"
          :key="mod.id"
          @click="selectModule(mod.id)"
          class="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer group"
          :class="activeModuleId === mod.id
            ? 'bg-[#99c30c] text-[#1a2b0d] shadow-md'
            : 'text-slate-200/90 hover:bg-white/10 hover:text-white'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <component :is="mod.icon" :size="17" class="shrink-0" />
            <span class="truncate">{{ mod.label }}</span>
          </div>
          <span
            v-if="getModuleBadgeCount(mod.id) > 0"
            class="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0"
            :class="activeModuleId === mod.id
              ? 'bg-[#1d2f11]/20 text-[#1a2b0d]'
              : 'bg-white/10 text-emerald-200'"
          >
            {{ getModuleBadgeCount(mod.id) }}
          </span>
        </button>
      </nav>

      <!-- System Health Mini Pill -->
      <div v-if="overview" class="mx-3 mb-3 p-3 rounded-xl bg-black/25 border border-white/10 space-y-1.5">
        <div class="flex items-center justify-between text-[10px] font-bold">
          <span class="text-emerald-200/70">Status Server</span>
          <span class="inline-flex items-center gap-1 text-[#b7e424]">
            <span class="w-1.5 h-1.5 rounded-full bg-[#99c30c] animate-pulse"></span> Online
          </span>
        </div>
        <div class="text-[11px] font-semibold text-white truncate">
          {{ overview.system.database_mode }}
        </div>
        <div class="text-[10px] text-emerald-200/60">
          {{ overview.stats.total_records }} total rekord tersimpan
        </div>
      </div>

      <!-- Footer Links -->
      <div class="p-3 border-t border-white/10 space-y-1 bg-[#16250c]">
        <button
          @click="openAdminUserSpace"
          class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-emerald-200 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ExternalLink :size="15" />
          <span>Ruang Admin (Sisi Aplikasi)</span>
        </button>
        <button
          @click="handleAdminLogout"
          class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
        >
          <LogOut :size="15" />
          <span>Keluar Admin</span>
        </button>
      </div>
    </aside>

    <!-- Main Right Content Area -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Top Bar with Command Search (Google / Stripe Pattern) -->
      <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button
            @click="mobileMenuOpen = true"
            class="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            <Menu :size="18" />
          </button>

          <!-- Global Command Palette Trigger -->
          <button
            @click="openCommandPalette"
            class="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-500 text-xs font-semibold transition-all cursor-pointer w-48 sm:w-72 md:w-80 text-left"
          >
            <Search :size="15" class="shrink-0 text-slate-400" />
            <span class="flex-1 truncate">Cari modul, data, atau aksi...</span>
            <kbd class="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white text-slate-500 rounded border border-slate-300 shadow-2xs">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            @click="openBroadcastModal"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-all cursor-pointer"
          >
            <Megaphone :size="14" />
            <span class="hidden sm:inline">Broadcast</span>
          </button>
          <button
            @click="refreshCurrentView"
            :disabled="isLoading"
            class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer disabled:opacity-50"
            title="Segarkan Data"
          >
            <RefreshCw :size="16" :class="{ 'animate-spin': isLoading }" />
          </button>
        </div>
      </header>

      <!-- Main Workspace -->
      <main class="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
        <!-- Module Title + Contextual Sub-Tabs Bar -->
        <div class="space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {{ currentModule.label }}
              </h1>
              <p class="text-xs text-slate-500 mt-0.5">
                {{ currentModule.description }}
              </p>
            </div>
            <div v-if="activeModuleId === 'overview'" class="flex items-center gap-2">
              <button
                @click="handleExportDb"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold shadow-2xs cursor-pointer"
              >
                <Download :size="14" /> Backup JSON
              </button>
            </div>
          </div>

          <!-- Horizontal Contextual Sub-Tabs (Only for multi-collection modules) -->
          <div
            v-if="currentModule.tabs && currentModule.tabs.length > 0"
            class="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 no-scrollbar"
          >
            <button
              v-for="tab in currentModule.tabs"
              :key="tab.id"
              @click="selectSubTab(tab.id)"
              class="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer -mb-[5px]"
              :class="activeSubTab === tab.id
                ? 'border-[#324d1d] text-[#324d1d] bg-[#99c30c]/10 rounded-t-xl'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/70 rounded-t-xl'"
            >
              <span>{{ tab.label }}</span>
              <span
                v-if="tab.id !== 'db_explorer'"
                class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full"
                :class="activeSubTab === tab.id ? 'bg-[#324d1d] text-white' : 'bg-slate-200/80 text-slate-600'"
              >
                {{ getCollectionCount(tab.id) }}
              </span>
            </button>
          </div>
        </div>

        <!-- ==================== 1. BERANDA / OVERVIEW ==================== -->
        <div v-if="activeModuleId === 'overview'" class="space-y-6">
          <!-- Actionable Attention Strip (Meta / Stripe "Needs Attention" Pattern) -->
          <div v-if="overview && actionableAlerts.length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div
              v-for="alert in actionableAlerts"
              :key="alert.title"
              @click="alert.action()"
              class="p-4 rounded-2xl border bg-white hover:shadow-sm transition-all cursor-pointer flex items-start gap-3"
              :class="alert.borderClass"
            >
              <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" :class="alert.iconBg">
                <component :is="alert.icon" :size="18" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-extrabold text-slate-800">{{ alert.title }}</p>
                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">{{ alert.subtitle }}</p>
              </div>
              <ChevronRight :size="16" class="text-slate-400 shrink-0 mt-1" />
            </div>
          </div>

          <!-- 4 Clean Primary KPI Cards -->
          <div v-if="overview" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div
              @click="navigateToCollection('users')"
              class="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#99c30c] transition-all cursor-pointer"
            >
              <div class="flex items-center justify-between text-slate-500">
                <span class="text-xs font-bold">Total Pengguna</span>
                <Users :size="18" class="text-[#324d1d]" />
              </div>
              <div class="text-3xl font-extrabold text-slate-900 mt-2">{{ overview.stats.total_users }}</div>
              <div class="text-[11px] text-slate-500 mt-1">Akun petani, mitra & kios aktif</div>
            </div>

            <div
              @click="navigateToCollection('farmlands')"
              class="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#99c30c] transition-all cursor-pointer"
            >
              <div class="flex items-center justify-between text-slate-500">
                <span class="text-xs font-bold">Lahan Sawah</span>
                <MapPin :size="18" class="text-[#324d1d]" />
              </div>
              <div class="text-3xl font-extrabold text-slate-900 mt-2">
                {{ overview.stats.total_farmlands }}
                <span class="text-sm font-bold text-[#324d1d]">({{ overview.stats.total_land_ha }} Ha)</span>
              </div>
              <div class="text-[11px] text-slate-500 mt-1">{{ overview.stats.total_farm_plans }} rencana tani & RAB aktif</div>
            </div>

            <div
              @click="navigateToCollection('ecosystem_services')"
              class="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#99c30c] transition-all cursor-pointer"
            >
              <div class="flex items-center justify-between text-slate-500">
                <span class="text-xs font-bold">Layanan & Mitra</span>
                <Store :size="18" class="text-amber-600" />
              </div>
              <div class="text-3xl font-extrabold text-slate-900 mt-2">{{ overview.stats.total_services }}</div>
              <div class="text-[11px] text-slate-500 mt-1">{{ overview.stats.total_partners }} mitra jejaring terverifikasi</div>
            </div>

            <div
              @click="navigateToCollection('diagnoses')"
              class="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#99c30c] transition-all cursor-pointer"
            >
              <div class="flex items-center justify-between text-slate-500">
                <span class="text-xs font-bold">Aktivitas Agri AI</span>
                <Sparkles :size="18" class="text-teal-600" />
              </div>
              <div class="text-3xl font-extrabold text-slate-900 mt-2">{{ overview.stats.total_diagnoses }}</div>
              <div class="text-[11px] text-slate-500 mt-1">{{ overview.stats.total_ai_sessions }} sesi konsultasi chat AI</div>
            </div>
          </div>

          <!-- Analytics & Recent Activity Split -->
          <div v-if="overview" class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <!-- Left 7 cols: Distribusi Penyakit & Peran -->
            <div class="lg:col-span-7 space-y-5">
              <div class="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div class="flex items-center justify-between">
                  <h3 class="text-sm font-extrabold text-slate-800">Distribusi Hasil Diagnosa Agri AI</h3>
                  <button @click="navigateToCollection('diagnoses')" class="text-xs font-bold text-[#324d1d] hover:underline cursor-pointer">
                    Kelola Diagnosa
                  </button>
                </div>
                <div class="space-y-3">
                  <div v-for="(count, disease) in overview.distributions.diseases" :key="disease" class="space-y-1">
                    <div class="flex justify-between text-xs font-semibold">
                      <span class="text-slate-700 truncate pr-2">{{ disease }}</span>
                      <span class="text-slate-900 font-extrabold shrink-0">{{ count }} kasus</span>
                    </div>
                    <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        class="h-full bg-teal-600 rounded-full transition-all"
                        :style="{ width: `${Math.max(6, Math.round((count / Math.max(1, overview.stats.total_diagnoses)) * 100))}%` }"
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div class="flex items-center justify-between">
                  <h3 class="text-sm font-extrabold text-slate-800">Komposisi Peran Pengguna</h3>
                  <button @click="navigateToCollection('users')" class="text-xs font-bold text-[#324d1d] hover:underline cursor-pointer">
                    Kelola Pengguna
                  </button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    v-for="(count, role) in overview.distributions.roles"
                    :key="role"
                    class="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
                  >
                    <span class="text-xs font-bold text-slate-600 truncate">{{ role }}</span>
                    <span class="text-sm font-extrabold text-[#324d1d]">{{ count }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right 5 cols: Aktivitas Terbaru -->
            <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
              <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 class="text-sm font-extrabold text-slate-800">Diagnosa & Akun Terbaru</h3>
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Feed</span>
              </div>
              <div class="divide-y divide-slate-100 flex-1">
                <div
                  v-for="d in overview.recent.diagnoses.slice(0, 4)"
                  :key="d.id"
                  class="px-5 py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
                >
                  <div class="min-w-0">
                    <p class="font-bold text-slate-800 truncate">{{ d.disease_name }}</p>
                    <p class="text-[11px] text-slate-400 truncate">{{ d.detected_at || d.created_at }}</p>
                  </div>
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0" :class="getSeverityClass(d.severity)">
                    {{ d.severity || 'Sedang' }}
                  </span>
                </div>
                <div
                  v-for="u in overview.recent.users.slice(0, 3)"
                  :key="u.id"
                  class="px-5 py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
                >
                  <div class="min-w-0">
                    <p class="font-bold text-slate-800 truncate">{{ u.full_name || u.name }}</p>
                    <p class="text-[11px] text-slate-400 truncate">Akun baru • {{ u.village || 'Lokasi belum diatur' }}</p>
                  </div>
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#324d1d] shrink-0">
                    {{ u.category_badge || u.role || 'Petani' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== 2. SYSTEM DATABASE EXPLORER SUB-TAB ==================== -->
        <div v-else-if="activeSubTab === 'db_explorer'" class="space-y-5">
          <div
            v-if="overview"
            class="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-50 text-[#324d1d] border border-emerald-200">
                  {{ overview.system.database_mode }}
                </span>
                <span
                  class="text-xs font-extrabold px-2.5 py-1 rounded-lg border"
                  :class="overview.system.has_gemini_key
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'"
                >
                  {{ overview.system.has_gemini_key ? 'Gemini API Aktif' : 'Gemini Mode Fallback' }}
                </span>
              </div>
              <p class="text-xs text-slate-500 pt-1">
                Akses tingkat lanjut (Developer/Admin) ke seluruh 18 koleksi database dan fitur ekspor cadangan penuh.
              </p>
            </div>
            <button
              @click="handleExportDb"
              class="px-4 py-2.5 rounded-xl bg-[#324d1d] hover:bg-[#243914] text-white text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Download :size="15" /> Unduh Backup Full JSON
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div
              v-for="col in collections"
              :key="col.name"
              @click="navigateToCollection(col.name)"
              class="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#99c30c] hover:shadow-sm transition-all cursor-pointer flex items-start justify-between gap-3"
            >
              <div class="min-w-0">
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">{{ col.group }}</span>
                <h4 class="text-sm font-extrabold text-slate-800 mt-0.5">{{ col.label }}</h4>
                <p class="text-[11px] text-slate-500 mt-1 line-clamp-2">{{ col.description }}</p>
                <span class="inline-block mt-2 font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                  {{ col.name }}
                </span>
              </div>
              <span class="px-2.5 py-1 rounded-xl bg-[#99c30c]/20 text-[#324d1d] text-xs font-extrabold shrink-0">
                {{ col.count }}
              </span>
            </div>
          </div>
        </div>

        <!-- ==================== 3. COLLECTION CONTENT TABLE ==================== -->
        <div v-else class="space-y-4">
          <!-- Table Toolbar -->
          <div class="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="relative flex-1 max-w-md">
              <Search :size="15" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                v-model="searchQuery"
                @input="debouncedSearch"
                type="text"
                :placeholder="`Filter ${activeCollectionMeta.label.toLowerCase()}...`"
                class="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold focus:outline-none focus:border-[#324d1d]"
              />
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold text-slate-500 px-2.5 py-1.5 rounded-lg bg-slate-100">
                {{ collectionItems.length }} Rekord
              </span>
              <button
                v-if="activeSubTab === 'notifications'"
                @click="openBroadcastModal"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Megaphone :size="14" /> Kirim Broadcast
              </button>
              <button
                @click="openCreateModal"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#324d1d] hover:bg-[#243914] text-white text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                <Plus :size="15" /> Tambah {{ activeCollectionMeta.label }}
              </button>
            </div>
          </div>

          <!-- Table Card -->
          <div class="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div v-if="isLoading" class="p-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 :size="24" class="animate-spin text-[#324d1d]" />
              <span class="text-xs font-semibold">Memuat {{ activeCollectionMeta.label }}...</span>
            </div>

            <div v-else-if="collectionItems.length === 0" class="p-12 text-center space-y-2">
              <Database :size="30" class="mx-auto text-slate-300" />
              <p class="text-sm font-bold text-slate-700">Tidak ada data pada tab ini</p>
              <p class="text-xs text-slate-400">Gunakan tombol Tambah di kanan atas untuk membuat konten baru.</p>
            </div>

            <div v-else class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-50/90 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-extrabold">
                    <th v-for="col in activeTableColumns" :key="col.key" class="px-4 py-3 whitespace-nowrap">
                      {{ col.label }}
                    </th>
                    <th class="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 text-xs">
                  <tr
                    v-for="item in collectionItems"
                    :key="item.id"
                    @click="openDetailModal(item)"
                    class="hover:bg-emerald-50/40 transition-colors cursor-pointer group"
                    title="Klik untuk melihat detail lengkap"
                  >
                    <td v-for="col in activeTableColumns" :key="col.key" class="px-4 py-3 align-middle max-w-[220px]">
                      <template v-if="col.type === 'badge'">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold" :class="getBadgeClass(col.key, item[col.key])">
                          {{ formatCellValue(item, col) }}
                        </span>
                      </template>
                      <template v-else-if="col.type === 'currency'">
                        <span class="font-bold text-[#324d1d] whitespace-nowrap">
                          Rp {{ (Number(item[col.key]) || 0).toLocaleString('id-ID') }}
                        </span>
                      </template>
                      <template v-else-if="col.type === 'boolean'">
                        <span
                          class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold"
                          :class="item[col.key] ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'"
                        >
                          {{ item[col.key] ? 'Ya / Aktif' : 'Tidak' }}
                        </span>
                      </template>
                      <template v-else-if="col.type === 'percent'">
                        <span class="font-bold text-slate-700">{{ Math.round((Number(item[col.key]) || 0) * 100) }}%</span>
                      </template>
                      <template v-else-if="col.type === 'mono'">
                        <span class="font-mono text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {{ item[col.key] || '-' }}
                        </span>
                      </template>
                      <template v-else-if="col.type === 'address'">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <MapPin :size="12" class="text-[#324d1d]/70 shrink-0" />
                          <span class="truncate font-medium text-slate-700 group-hover:text-[#324d1d]" :title="String(formatCellValue(item, col))">
                            {{ formatCellValue(item, col) }}
                          </span>
                        </div>
                      </template>
                      <template v-else>
                        <div class="truncate font-medium text-slate-700" :title="String(formatCellValue(item, col))">
                          {{ formatCellValue(item, col) }}
                        </div>
                      </template>
                    </td>
                    <td class="px-4 py-3 text-right whitespace-nowrap" @click.stop>
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          @click="openDetailModal(item)"
                          class="p-1.5 rounded-lg bg-emerald-50 hover:bg-[#324d1d] text-[#324d1d] hover:text-white transition-colors cursor-pointer"
                          title="Lihat Detail"
                        >
                          <Eye :size="14" />
                        </button>
                        <button
                          @click="openEditModal(item)"
                          class="p-1.5 rounded-lg bg-slate-100 hover:bg-[#324d1d] text-slate-600 hover:text-white transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Pencil :size="14" />
                        </button>
                        <button
                          @click="handleDeleteItem(item)"
                          class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white transition-colors cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 :size="14" />
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- ==================== MODAL: COMMAND PALETTE (CTRL + K) ==================== -->
    <div
      v-if="isCommandOpen"
      @click.self="isCommandOpen = false"
      class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-start justify-center pt-[12vh] p-4"
    >
      <div class="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
          <Search :size="18" class="text-[#324d1d]" />
          <input
            ref="commandInputRef"
            v-model="commandQuery"
            @keydown.enter.prevent="executeFirstCommand"
            @keydown.esc="isCommandOpen = false"
            type="text"
            placeholder="Ketik nama menu, koleksi, atau aksi cepat (contoh: layanan, broadcast, backup)..."
            class="flex-1 text-sm font-semibold text-slate-800 focus:outline-none"
          />
          <button @click="isCommandOpen = false" class="text-[10px] font-mono bg-slate-100 px-2 py-1 rounded text-slate-500 cursor-pointer">
            ESC
          </button>
        </div>
        <div class="max-h-80 overflow-y-auto divide-y divide-slate-100">
          <button
            v-for="cmd in filteredCommands"
            :key="cmd.id"
            @click="runCommand(cmd)"
            class="w-full px-4 py-3 hover:bg-[#99c30c]/15 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-slate-800">{{ cmd.label }}</p>
              <p class="text-[11px] text-slate-500 truncate">{{ cmd.subtitle }}</p>
            </div>
            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 shrink-0">
              {{ cmd.category }}
            </span>
          </button>
          <div v-if="filteredCommands.length === 0" class="p-8 text-center text-xs text-slate-400">
            Tidak ada modul atau aksi yang cocok dengan "{{ commandQuery }}".
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: DETAIL RECORD ==================== -->
    <div
      v-if="isDetailOpen && detailItem"
      @click.self="closeDetailModal"
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        <div class="px-6 py-4 bg-[#1d2f11] text-white flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold">
              Detail {{ activeCollectionMeta.label }}
            </h3>
            <p class="text-[11px] text-emerald-200/80 font-mono">
              ID: {{ detailItem.id || '-' }}
            </p>
          </div>
          <button @click="closeDetailModal" class="p-1.5 rounded-xl hover:bg-white/10 cursor-pointer">
            <X :size="18" />
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          <!-- Tampilan Khusus Pengguna & Akun -->
          <template v-if="activeSubTab === 'users'">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nama Lengkap</p>
                <p class="font-bold text-slate-800 mt-0.5 text-sm">{{ detailItem.full_name || detailItem.name || '-' }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Username</p>
                <p class="font-semibold text-slate-700 mt-0.5">{{ detailItem.username || '-' }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">No. HP / WhatsApp</p>
                <p class="font-semibold text-slate-700 mt-0.5">{{ detailItem.phone_number || '-' }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Peran Pengguna</p>
                <span class="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  {{ detailItem.role || detailItem.category_badge || '-' }}
                </span>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Komoditas Utama</p>
                <p class="font-semibold text-slate-700 mt-0.5">{{ detailItem.commodity || '-' }}</p>
              </div>
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Luas Lahan</p>
                <p class="font-semibold text-slate-700 mt-0.5">{{ detailItem.land_size_ha !== undefined ? `${detailItem.land_size_ha} Ha` : '-' }}</p>
              </div>
            </div>

            <div class="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 space-y-2.5">
              <div class="flex items-center gap-1.5 text-[#324d1d] font-extrabold text-xs">
                <MapPin :size="14" />
                <span>Detail Domisili & Alamat Lengkap</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <p class="text-[10px] font-bold uppercase text-slate-400">Provinsi</p>
                  <p class="font-semibold text-slate-800">{{ detailItem.province || '-' }}</p>
                </div>
                <div>
                  <p class="text-[10px] font-bold uppercase text-slate-400">Kota / Kabupaten</p>
                  <p class="font-semibold text-slate-800">{{ detailItem.city || '-' }}</p>
                </div>
                <div>
                  <p class="text-[10px] font-bold uppercase text-slate-400">Kecamatan</p>
                  <p class="font-semibold text-slate-800">{{ detailItem.district || '-' }}</p>
                </div>
                <div>
                  <p class="text-[10px] font-bold uppercase text-slate-400">Kelurahan / Desa</p>
                  <p class="font-semibold text-slate-800">{{ detailItem.subdistrict || detailItem.village || '-' }}</p>
                </div>
                <div class="sm:col-span-2">
                  <p class="text-[10px] font-bold uppercase text-slate-400">Alamat Lengkap</p>
                  <p class="font-semibold text-slate-800">{{ detailItem.address || '-' }}</p>
                </div>
                <div v-if="detailItem.latitude && detailItem.longitude" class="sm:col-span-2">
                  <p class="text-[10px] font-bold uppercase text-slate-400">Koordinat Lokasi</p>
                  <p class="font-mono text-[11px] text-slate-600">{{ detailItem.latitude }}, {{ detailItem.longitude }}</p>
                </div>
              </div>
            </div>

            <div v-if="detailItem.bio" class="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bio / Deskripsi</p>
              <p class="font-medium text-slate-700 mt-0.5 leading-relaxed">{{ detailItem.bio }}</p>
            </div>

            <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 text-[#324d1d]">
                <ShieldCheck :size="15" class="shrink-0" />
                <div>
                  <p class="font-extrabold text-[11px]">Perlindungan Data Pribadi (UU PDP)</p>
                  <p class="text-[10px] text-slate-600">No. HP & Alamat dienkripsi AES-256-GCM • PIN di-hash satu arah (scrypt)</p>
                </div>
              </div>
              <span class="px-2 py-0.5 rounded-full bg-[#324d1d] text-white text-[10px] font-bold shrink-0">
                Aktif
              </span>
            </div>
          </template>

          <!-- Tampilan Umum untuk Koleksi Lainnya -->
          <template v-else>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                v-for="entry in detailEntries"
                :key="entry.key"
                class="p-3 rounded-xl bg-slate-50 border border-slate-100"
                :class="entry.wide ? 'sm:col-span-2' : ''"
              >
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">{{ entry.label }}</p>
                <p class="font-semibold text-slate-800 mt-0.5 break-words whitespace-pre-wrap">{{ entry.value }}</p>
              </div>
            </div>
          </template>
        </div>

        <div class="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            @click="closeDetailModal"
            class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer"
          >
            Tutup
          </button>
          <button
            @click="editFromDetail"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#324d1d] hover:bg-[#243914] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Pencil :size="13" /> Edit Data
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: CREATE / EDIT RECORD ==================== -->
    <div
      v-if="isEditorOpen"
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div class="px-6 py-4 bg-[#1d2f11] text-white flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold">
              {{ editorMode === 'create' ? 'Tambah Data Baru' : 'Edit Konten' }} — {{ activeCollectionMeta.label }}
            </h3>
            <p class="text-[11px] text-emerald-200/80">
              {{ editorMode === 'edit' ? `ID: ${editingItemId}` : `Koleksi: ${activeSubTab}` }}
            </p>
          </div>
          <button @click="closeEditorModal" class="p-1.5 rounded-xl hover:bg-white/10 cursor-pointer">
            <X :size="18" />
          </button>
        </div>

        <div v-if="hasStructuredFields" class="px-6 pt-4 pb-2 border-b border-slate-100 flex items-center gap-2">
          <button
            @click="switchEditorInputMode('form')"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
            :class="editorInputMode === 'form' ? 'bg-[#324d1d] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          >
            Form Terstruktur
          </button>
          <button
            @click="switchEditorInputMode('json')"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            :class="editorInputMode === 'json' ? 'bg-[#324d1d] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
          >
            <Code2 :size="13" /> Editor JSON
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1 space-y-4">
          <div
            v-if="editorError"
            class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle :size="15" class="shrink-0" />
            <span>{{ editorError }}</span>
          </div>

          <div v-if="editorInputMode === 'form' && hasStructuredFields" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div v-for="field in currentFormSchema" :key="field.key" :class="field.fullWidth ? 'sm:col-span-2' : ''">
              <div class="flex items-center justify-between mb-1">
                <label class="block text-xs font-bold text-slate-700">
                  {{ field.label }} <span v-if="field.required" class="text-rose-500">*</span>
                </label>
                <button
                  v-if="field.key === 'village' || field.key === 'location'"
                  type="button"
                  @click="fillEditorLocation(field.key)"
                  :disabled="isDetectingEditorLoc"
                  class="text-[10px] font-bold text-[#324d1d] hover:underline cursor-pointer disabled:opacity-60"
                >
                  {{ isDetectingEditorLoc ? 'Mendeteksi...' : 'Lokasi Saya' }}
                </button>
              </div>

              <select
                v-if="field.type === 'select'"
                v-model="formModel[field.key]"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-[#324d1d]"
              >
                <option v-for="opt in field.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>

              <textarea
                v-else-if="field.type === 'textarea'"
                v-model="formModel[field.key]"
                rows="3"
                :placeholder="field.placeholder || ''"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-[#324d1d]"
              ></textarea>

              <label v-else-if="field.type === 'checkbox'" class="flex items-center gap-2.5 py-2 cursor-pointer">
                <input v-model="formModel[field.key]" type="checkbox" class="w-4 h-4 rounded accent-[#324d1d]" />
                <span class="text-xs font-semibold text-slate-600">{{ field.placeholder || 'Aktif' }}</span>
              </label>

              <input
                v-else
                v-model="formModel[field.key]"
                :type="field.type || 'text'"
                :step="field.type === 'number' ? 'any' : undefined"
                :placeholder="field.placeholder || ''"
                class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-[#324d1d]"
              />
            </div>

            <!-- Dropdown Bertingkat Wilayah (Provinsi -> Kota -> Kecamatan -> Kelurahan -> Alamat) khusus Pengguna -->
            <div v-if="activeSubTab === 'users'" class="sm:col-span-2">
              <DomicilePicker
                :key="editingItemId || 'new'"
                v-model="editorDomicile"
                label="Domisili & Alamat Lengkap (Provinsi → Kota → Kecamatan → Kelurahan)"
              />
            </div>
          </div>

          <div v-else class="space-y-2">
            <label class="block text-xs font-bold text-slate-700">Payload JSON Data</label>
            <textarea
              v-model="rawJsonText"
              rows="14"
              spellcheck="false"
              class="w-full p-3.5 rounded-2xl border border-slate-300 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none focus:border-[#99c30c]"
            ></textarea>
          </div>
        </div>

        <div class="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            @click="closeEditorModal"
            type="button"
            class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            @click="handleSaveRecord"
            :disabled="isSaving"
            type="button"
            class="px-5 py-2 rounded-xl bg-[#324d1d] hover:bg-[#243914] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Loader2 v-if="isSaving" :size="14" class="animate-spin" />
            <Save v-else :size="14" />
            <span>{{ isSaving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL: BROADCAST NOTIFIKASI ==================== -->
    <div
      v-if="isBroadcastOpen"
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div class="px-6 py-4 bg-amber-600 text-white flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Megaphone :size="18" />
            <h3 class="text-base font-bold">Kirim Broadcast Notifikasi</h3>
          </div>
          <button @click="isBroadcastOpen = false" class="p-1 rounded-lg hover:bg-white/20 cursor-pointer">
            <X :size="18" />
          </button>
        </div>

        <form @submit.prevent="handleSendBroadcast" class="p-6 space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Target Penerima</label>
            <select
              v-model="broadcastForm.target_user_id"
              class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">Semua Pengguna Terdaftar ({{ allUsersForSelect.length }} Akun)</option>
              <option v-for="u in allUsersForSelect" :key="u.id" :value="u.id">
                {{ u.full_name || u.name }} (@{{ u.username || u.id }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Judul Pengumuman *</label>
            <input
              v-model="broadcastForm.title"
              type="text"
              required
              placeholder="Contoh: Peringatan Hujan Lebat & Jadwal Pemupukan"
              class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Isi Pesan *</label>
            <textarea
              v-model="broadcastForm.message"
              rows="4"
              required
              placeholder="Tuliskan informasi penting yang ingin disampaikan kepada petani..."
              class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:border-amber-500"
            ></textarea>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              @click="isBroadcastOpen = false"
              class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="isSendingBroadcast"
              class="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Loader2 v-if="isSendingBroadcast" :size="14" class="animate-spin" />
              <Send v-else :size="14" />
              <span>{{ isSendingBroadcast ? 'Mengirim...' : 'Kirim Sekarang' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useUserState } from '@/services/userState';
import {
  ShieldCheck,
  Lock,
  Loader2,
  ArrowLeft,
  AlertCircle,
  AlertTriangle,
  LayoutDashboard,
  Users,
  MapPin,
  Store,
  Package,
  Sparkles,
  Bell,
  Database,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  Download,
  Megaphone,
  Send,
  Save,
  X,
  Menu,
  LogOut,
  ExternalLink,
  Code2,
  ChevronRight,
  SlidersHorizontal
} from 'lucide-vue-next';
import {
  adminApi,
  getAdminToken,
  AdminOverview,
  AdminCollectionInfo
} from '@/services/adminApi';
import { showConfirm, showSuccess, showError } from '@/utils/swal';
import { detectRealLocation } from '@/utils/locationHelper';
import DomicilePicker, { type DomicileValue } from '@/components/ui/DomicilePicker.vue';

// ==================== 6 TASK-CENTRIC MAIN MODULES ====================
interface ModuleDef {
  id: string;
  label: string;
  description: string;
  icon: any;
  tabs?: { id: string; label: string }[];
}

const MAIN_MODULES: ModuleDef[] = [
  {
    id: 'overview',
    label: 'Beranda',
    description: 'Ringkasan kesehatan ekosistem, peringatan prioritas, dan aktivitas terkini.',
    icon: LayoutDashboard
  },
  {
    id: 'users_land',
    label: 'Pengguna & Lahan',
    description: 'Kelola akun petani, petak lahan sawah GIS, serta rencana tanam & RAB.',
    icon: Users,
    tabs: [
      { id: 'users', label: 'Akun Pengguna' },
      { id: 'farmlands', label: 'Lahan Sawah' },
      { id: 'farm_plans', label: 'Rencana Tani AI' }
    ]
  },
  {
    id: 'market',
    label: 'Layanan & Pasar',
    description: 'Kelola direktori mitra jasa, kios saprotan, bursa panen, dan transaksi.',
    icon: Store,
    tabs: [
      { id: 'ecosystem_services', label: 'Direktori Layanan' },
      { id: 'partners', label: 'Mitra Jejaring' },
      { id: 'shop_products', label: 'Produk Kios' },
      { id: 'service_orders', label: 'Pesanan Layanan' },
      { id: 'saprotan_orders', label: 'Pesanan Saprotan' },
      { id: 'market_listings', label: 'Bursa Panen' },
      { id: 'offers', label: 'Penawaran Panen' }
    ]
  },
  {
    id: 'logistics',
    label: 'Logistik Tani',
    description: 'Pantau ketersediaan gudang saprotan petani dan catatan lumbung hasil panen.',
    icon: Package,
    tabs: [
      { id: 'inventory', label: 'Gudang Saprotan' },
      { id: 'harvests', label: 'Lumbung Panen' }
    ]
  },
  {
    id: 'ai_community',
    label: 'Agri AI & Komunitas',
    description: 'Audit riwayat diagnosa penyakit daun, sesi konsultasi AI, dan moderasi diskusi.',
    icon: Sparkles,
    tabs: [
      { id: 'diagnoses', label: 'Diagnosa Penyakit' },
      { id: 'ai_chat_sessions', label: 'Sesi Chat AI' },
      { id: 'community_posts', label: 'Postingan Komunitas' },
      { id: 'product_discussions', label: 'Diskusi Produk' },
      { id: 'order_messages', label: 'Pesan Pesanan' }
    ]
  },
  {
    id: 'system',
    label: 'Siaran & Sistem',
    description: 'Kirim notifikasi broadcast, kelola seluruh koleksi database, dan unduh backup JSON.',
    icon: SlidersHorizontal,
    tabs: [
      { id: 'notifications', label: 'Broadcast & Notifikasi' },
      { id: 'db_explorer', label: 'Database & Backup' }
    ]
  }
];

// ==================== AUTH & NAV STATE ====================
const router = useRouter();
const { loginAsAdmin, logout: logoutUserState } = useUserState();
const isAdminAuth = ref<boolean>(!!getAdminToken());
const isLoggingIn = ref(false);
const loginError = ref<string | null>(null);
const loginForm = ref({ username: 'admin', passcode: '' });

const mobileMenuOpen = ref(false);
const activeModuleId = ref<string>('overview');
const activeSubTab = ref<string>('users');
const isLoading = ref(false);
const overview = ref<AdminOverview | null>(null);
const collections = ref<AdminCollectionInfo[]>([]);
const collectionItems = ref<any[]>([]);
const searchQuery = ref('');
let searchTimer: any = null;

// ==================== COMMAND PALETTE STATE ====================
const isCommandOpen = ref(false);
const commandQuery = ref('');
const commandInputRef = ref<HTMLInputElement | null>(null);

// ==================== DETAIL MODAL STATE ====================
const isDetailOpen = ref(false);
const detailItem = ref<Record<string, any> | null>(null);

const detailEntries = computed(() => {
  if (!detailItem.value) return [];
  const schemaMap = new Map(currentFormSchema.value.map((f) => [f.key, f.label]));
  return Object.entries(detailItem.value)
    .filter(([k]) => k !== 'pin')
    .map(([key, raw]) => {
      const label = schemaMap.get(key) || key.replace(/_/g, ' ');
      let value = '-';
      if (raw !== undefined && raw !== null && raw !== '') {
        if (typeof raw === 'boolean') value = raw ? 'Ya / Aktif' : 'Tidak';
        else if (typeof raw === 'object') value = JSON.stringify(raw, null, 2);
        else value = String(raw);
      }
      return {
        key,
        label,
        value,
        wide: value.length > 48 || typeof raw === 'object'
      };
    });
});

function openDetailModal(item: any) {
  detailItem.value = item;
  isDetailOpen.value = true;
}

function closeDetailModal() {
  isDetailOpen.value = false;
  detailItem.value = null;
}

function editFromDetail() {
  const target = detailItem.value;
  closeDetailModal();
  if (target) openEditModal(target);
}

// ==================== EDITOR MODAL STATE ====================
const isEditorOpen = ref(false);
const editorMode = ref<'create' | 'edit'>('create');
const editorInputMode = ref<'form' | 'json'>('form');
const editingItemId = ref<string>('');
const formModel = ref<Record<string, any>>({});
const rawJsonText = ref('');
const editorError = ref<string | null>(null);
const isSaving = ref(false);
const isDetectingEditorLoc = ref(false);

const editorDomicile = ref<DomicileValue>({
  address: '',
  province: '',
  city: '',
  district: '',
  subdistrict: '',
  village: '',
});

watch(
  editorDomicile,
  (val) => {
    if (activeSubTab.value === 'users' && isEditorOpen.value) {
      formModel.value.address = val.address;
      formModel.value.province = val.province;
      formModel.value.city = val.city;
      formModel.value.district = val.district;
      formModel.value.subdistrict = val.subdistrict;
      formModel.value.village = val.village;
      if (val.latitude !== undefined) formModel.value.latitude = val.latitude;
      if (val.longitude !== undefined) formModel.value.longitude = val.longitude;
    }
  },
  { deep: true }
);

const fillEditorLocation = async (fieldKey: string) => {
  isDetectingEditorLoc.value = true;
  const loc = await detectRealLocation();
  if (loc?.label) {
    formModel.value[fieldKey] = loc.label;
    if (activeSubTab.value === 'users') {
      formModel.value.address = loc.address || formModel.value.address || '';
      formModel.value.province = loc.province || '';
      formModel.value.city = loc.city || '';
      formModel.value.district = loc.district || '';
      formModel.value.subdistrict = loc.subdistrict || '';
      formModel.value.village = loc.label;
    }
    if ('latitude' in formModel.value || activeSubTab.value === 'farmlands') {
      formModel.value.latitude = loc.lat;
      formModel.value.longitude = loc.lon;
    }
  } else {
    showError('Lokasi Tidak Terdeteksi', 'Izinkan akses lokasi pada browser Anda.');
  }
  isDetectingEditorLoc.value = false;
};

// ==================== BROADCAST MODAL STATE ====================
const isBroadcastOpen = ref(false);
const isSendingBroadcast = ref(false);
const allUsersForSelect = ref<any[]>([]);
const broadcastForm = ref({ target_user_id: 'ALL', title: '', message: '' });

// ==================== FORM SCHEMAS ====================
interface FormField {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'textarea' | 'select' | 'checkbox';
  required?: boolean;
  fullWidth?: boolean;
  placeholder?: string;
  defaultValue?: any;
  options?: { value: string; label: string }[];
}

const FORM_SCHEMAS: Record<string, FormField[]> = {
  users: [
    { key: 'full_name', label: 'Nama Lengkap', required: true, placeholder: 'Pak Budi Santoso' },
    { key: 'username', label: 'Username', required: true, placeholder: 'budi_tani' },
    { key: 'phone_number', label: 'Nomor HP / WhatsApp', required: true, placeholder: '081234567890' },
    { key: 'pin', label: 'Reset PIN Baru (Kosongkan jika tetap)', placeholder: 'Isi 4-8 digit untuk mengganti PIN (ter-hash scrypt)' },
    {
      key: 'role',
      label: 'Peran Pengguna',
      type: 'select',
      defaultValue: 'PETANI_MANDIRI',
      options: [
        { value: 'PETANI_MANDIRI', label: 'Petani Mandiri' },
        { value: 'JASA_TRAKTOR', label: 'Jasa Traktor' },
        { value: 'JASA_PENGAIRAN', label: 'Jasa Pengairan' },
        { value: 'JASA_CANGKUL', label: 'Regu Buruh Tanam' },
        { value: 'KIOS_SAPROTAN', label: 'Kios Saprotan' },
        { value: 'PENGGILINGAN_PADI', label: 'Penggilingan Padi' }
      ]
    },
    { key: 'commodity', label: 'Komoditas Utama', defaultValue: 'Padi Inpari 32' },
    { key: 'land_size_ha', label: 'Luas Lahan (Ha)', type: 'number', defaultValue: 1.0 },
    { key: 'bio', label: 'Bio / Deskripsi Singkat', type: 'textarea', fullWidth: true }
  ],
  farmlands: [
    { key: 'name', label: 'Nama Petak Sawah', required: true, placeholder: 'Sawah Blok Utara' },
    { key: 'user_id', label: 'ID Pemilik (user_id)', required: true, defaultValue: 'usr_petani' },
    { key: 'owner_name', label: 'Nama Pemilik', defaultValue: 'Pak Joko' },
    { key: 'land_size_ha', label: 'Luas Lahan (Ha)', type: 'number', required: true, defaultValue: 1.0 },
    { key: 'commodity', label: 'Komoditas', defaultValue: 'Padi Sawah Inpari 32' },
    { key: 'location', label: 'Lokasi Lahan', defaultValue: 'Desa Sukamaju, Jawa Timur' },
    { key: 'soil_type', label: 'Jenis Tanah', defaultValue: 'Lempung Berliat (Subur)' },
    { key: 'water_source', label: 'Sumber Air', defaultValue: 'Irigasi Teknis Bendungan' },
    { key: 'latitude', label: 'Latitude GPS', type: 'number', defaultValue: -7.2504 },
    { key: 'longitude', label: 'Longitude GPS', type: 'number', defaultValue: 112.7512 },
    {
      key: 'status',
      label: 'Status Lahan',
      type: 'select',
      defaultValue: 'ACTIVE',
      options: [
        { value: 'ACTIVE', label: 'ACTIVE (Aktif)' },
        { value: 'DRAFT', label: 'DRAFT' },
        { value: 'HARVESTED', label: 'HARVESTED (Panen)' }
      ]
    },
    { key: 'total_budget', label: 'Total Plafon RAB (Rp)', type: 'number', defaultValue: 6400000 }
  ],
  ecosystem_services: [
    { key: 'title', label: 'Judul Layanan / Produk', required: true, fullWidth: true, placeholder: 'Sewa Traktor Quick Kubota + Operator' },
    {
      key: 'category',
      label: 'Kategori Layanan',
      type: 'select',
      defaultValue: 'JASA_TRAKTOR',
      options: [
        { value: 'JASA_TRAKTOR', label: 'Jasa Olah Tanah (Traktor)' },
        { value: 'JASA_PENGAIRAN', label: 'Jasa Pengairan & Pompa' },
        { value: 'JASA_TENAGA_KERJA', label: 'Tenaga Kerja Tani' },
        { value: 'SAPROTAN', label: 'Pupuk & Benih (Saprotan)' },
        { value: 'HASIL_PANEN', label: 'Penyerapan Panen' },
        { value: 'PASCA_PANEN', label: 'Jasa Pasca Panen' }
      ]
    },
    { key: 'provider_name', label: 'Nama Penyedia / Mitra', required: true, placeholder: 'Mas Bambang' },
    { key: 'price', label: 'Harga Tarif (Rp)', type: 'number', required: true, defaultValue: 150000 },
    { key: 'price_unit', label: 'Satuan Tarif', defaultValue: '/ hektar', placeholder: '/ hektar atau / sak' },
    { key: 'phone', label: 'Nomor WhatsApp', required: true, placeholder: '628123456789' },
    { key: 'location', label: 'Lokasi Layanan', defaultValue: 'Desa Sukamaju' },
    { key: 'is_available', label: 'Ketersediaan', type: 'checkbox', defaultValue: true, placeholder: 'Layanan tersedia saat ini' },
    { key: 'description', label: 'Deskripsi Lengkap', type: 'textarea', fullWidth: true }
  ],
  partners: [
    { key: 'name', label: 'Nama Mitra / KUD', required: true, placeholder: 'Penggilingan Padi Sri Jaya' },
    { key: 'pic_name', label: 'Penanggung Jawab (PIC)', required: true, placeholder: 'Bpk. Hendra' },
    { key: 'category', label: 'Kategori', defaultValue: 'PENGGILINGAN' },
    { key: 'category_label', label: 'Label Kategori', defaultValue: 'Penggilingan Padi' },
    { key: 'phone_whatsapp', label: 'Nomor WhatsApp', required: true, placeholder: '6281356789012' },
    { key: 'location', label: 'Lokasi', defaultValue: 'Desa Sukamaju' },
    { key: 'is_verified', label: 'Verifikasi', type: 'checkbox', defaultValue: true, placeholder: 'Mitra Terverifikasi' },
    { key: 'description', label: 'Deskripsi Mitra', type: 'textarea', fullWidth: true }
  ],
  inventory: [
    { key: 'name', label: 'Nama Barang Saprotan', required: true, placeholder: 'Pupuk Urea Bersubsidi' },
    { key: 'user_id', label: 'ID Pemilik (user_id)', defaultValue: 'usr_petani' },
    {
      key: 'type',
      label: 'Jenis Saprotan',
      type: 'select',
      defaultValue: 'PUPUK',
      options: [
        { value: 'PUPUK', label: 'Pupuk' },
        { value: 'BENIH', label: 'Benih' },
        { value: 'PESTISIDA', label: 'Pestisida / Obat' },
        { value: 'ALAT', label: 'Alat Tani' }
      ]
    },
    { key: 'quantity', label: 'Jumlah Stok', type: 'number', defaultValue: 5 },
    { key: 'unit', label: 'Satuan', defaultValue: 'Sak (50kg)' },
    { key: 'min_threshold', label: 'Batas Peringatan Minimum', type: 'number', defaultValue: 2 },
    { key: 'notes', label: 'Catatan', type: 'textarea', fullWidth: true }
  ],
  harvests: [
    { key: 'commodity', label: 'Komoditas Panen', required: true, defaultValue: 'Gabah Kering Panen (GKP)' },
    { key: 'user_id', label: 'ID Pemilik (user_id)', defaultValue: 'usr_petani' },
    { key: 'total_weight_kg', label: 'Total Berat (kg)', type: 'number', required: true, defaultValue: 2500 },
    { key: 'harvest_date', label: 'Tanggal Panen', defaultValue: new Date().toISOString().slice(0, 10) },
    {
      key: 'status',
      label: 'Status Penyimpanan',
      type: 'select',
      defaultValue: 'TERSIMPAN',
      options: [
        { value: 'TERSIMPAN', label: 'TERSIMPAN' },
        { value: 'TERJUAL', label: 'TERJUAL' },
        { value: 'SEBAGIAN_TERJUAL', label: 'SEBAGIAN_TERJUAL' }
      ]
    },
    { key: 'notes', label: 'Catatan Kualitas / Kadar Air', type: 'textarea', fullWidth: true }
  ],
  shop_products: [
    { key: 'name', label: 'Nama Produk Kios', required: true },
    { key: 'category', label: 'Kategori', defaultValue: 'PUPUK' },
    { key: 'price', label: 'Harga (Rp)', type: 'number', defaultValue: 112500 },
    { key: 'unit', label: 'Satuan', defaultValue: 'Sak 50kg' },
    { key: 'seller_name', label: 'Nama Kios / Penjual', defaultValue: 'Kios Tani Subur Makmur' },
    { key: 'is_subsidi', label: 'Pupuk Subsidi', type: 'checkbox', defaultValue: false, placeholder: 'Produk Bersubsidi' },
    { key: 'description', label: 'Deskripsi Produk', type: 'textarea', fullWidth: true }
  ],
  community_posts: [
    { key: 'title', label: 'Judul Postingan', required: true, fullWidth: true },
    { key: 'author_name', label: 'Nama Penulis', defaultValue: 'Admin AgriBuddy' },
    { key: 'author_role', label: 'Peran Penulis', defaultValue: 'Pengelola Ekosistem' },
    { key: 'category', label: 'Kategori', defaultValue: 'INFO_TANI' },
    { key: 'content', label: 'Isi Postingan', type: 'textarea', required: true, fullWidth: true }
  ],
  notifications: [
    { key: 'user_id', label: 'ID Penerima (user_id)', required: true, defaultValue: 'usr_petani' },
    { key: 'title', label: 'Judul Notifikasi', required: true },
    { key: 'type', label: 'Tipe Notifikasi', defaultValue: 'SYSTEM_ANNOUNCEMENT' },
    { key: 'is_read', label: 'Status Dibaca', type: 'checkbox', defaultValue: false, placeholder: 'Sudah dibaca' },
    { key: 'message', label: 'Isi Pesan', type: 'textarea', required: true, fullWidth: true }
  ]
};

// ==================== TABLE COLUMNS ====================
interface TableCol {
  key: string;
  label: string;
  type?: 'text' | 'badge' | 'currency' | 'boolean' | 'percent' | 'mono' | 'address';
  fallbackKey?: string;
}

const TABLE_COLUMNS: Record<string, TableCol[]> = {
  users: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'full_name', label: 'Nama Lengkap', fallbackKey: 'name' },
    { key: 'username', label: 'Username' },
    { key: 'phone_number', label: 'No. HP' },
    { key: 'role', label: 'Peran', type: 'badge', fallbackKey: 'category_badge' },
    { key: 'address', label: 'Alamat / Domisili', type: 'address' }
  ],
  farmlands: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'name', label: 'Nama Petak' },
    { key: 'owner_name', label: 'Pemilik', fallbackKey: 'user_id' },
    { key: 'land_size_ha', label: 'Luas (Ha)' },
    { key: 'commodity', label: 'Komoditas' },
    { key: 'total_budget', label: 'RAB', type: 'currency' },
    { key: 'status', label: 'Status', type: 'badge' }
  ],
  ecosystem_services: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'title', label: 'Judul Layanan' },
    { key: 'provider_name', label: 'Penyedia' },
    { key: 'category_label', label: 'Kategori', type: 'badge', fallbackKey: 'category' },
    { key: 'price', label: 'Tarif', type: 'currency' },
    { key: 'phone', label: 'WhatsApp' },
    { key: 'is_available', label: 'Tersedia', type: 'boolean' }
  ],
  partners: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'name', label: 'Nama Mitra' },
    { key: 'pic_name', label: 'PIC' },
    { key: 'category_label', label: 'Kategori', type: 'badge', fallbackKey: 'category' },
    { key: 'phone_whatsapp', label: 'WhatsApp' },
    { key: 'is_verified', label: 'Terverifikasi', type: 'boolean' }
  ],
  inventory: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'name', label: 'Nama Saprotan' },
    { key: 'type', label: 'Jenis', type: 'badge' },
    { key: 'quantity', label: 'Stok' },
    { key: 'unit', label: 'Satuan' },
    { key: 'min_threshold', label: 'Min. Batas' },
    { key: 'user_id', label: 'Pemilik', type: 'mono' }
  ],
  harvests: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'commodity', label: 'Komoditas' },
    { key: 'total_weight_kg', label: 'Berat (kg)' },
    { key: 'harvest_date', label: 'Tanggal Panen' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'user_id', label: 'Pemilik', type: 'mono' }
  ],
  diagnoses: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'disease_name', label: 'Hasil Diagnosa' },
    { key: 'severity', label: 'Risiko / Status', type: 'badge' },
    { key: 'confidence', label: 'Akurasi', type: 'percent' },
    { key: 'ai_provider', label: 'Engine AI' },
    { key: 'detected_at', label: 'Waktu Deteksi', fallbackKey: 'created_at' }
  ],
  ai_chat_sessions: [
    { key: 'id', label: 'ID Sesi', type: 'mono' },
    { key: 'title', label: 'Topik Konsultasi' },
    { key: 'user_id', label: 'User ID', type: 'mono' },
    { key: 'updated_at', label: 'Terakhir Aktif', fallbackKey: 'created_at' }
  ],
  notifications: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'title', label: 'Judul' },
    { key: 'message', label: 'Pesan' },
    { key: 'user_id', label: 'Penerima', type: 'mono' },
    { key: 'is_read', label: 'Dibaca', type: 'boolean' }
  ],
  farm_plans: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'user_id', label: 'User ID', type: 'mono' },
    { key: 'commodity', label: 'Komoditas' },
    { key: 'land_size_ha', label: 'Luas (Ha)' },
    { key: 'location', label: 'Lokasi' }
  ],
  shop_products: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'name', label: 'Produk' },
    { key: 'category', label: 'Kategori', type: 'badge' },
    { key: 'price', label: 'Harga', type: 'currency' },
    { key: 'seller_name', label: 'Kios' },
    { key: 'is_subsidi', label: 'Subsidi', type: 'boolean' }
  ],
  community_posts: [
    { key: 'id', label: 'ID', type: 'mono' },
    { key: 'title', label: 'Judul' },
    { key: 'author_name', label: 'Penulis' },
    { key: 'category', label: 'Kategori', type: 'badge' },
    { key: 'likes_count', label: 'Suka' }
  ]
};

// ==================== COMPUTED ====================
const currentModule = computed(() => MAIN_MODULES.find((m) => m.id === activeModuleId.value) || MAIN_MODULES[0]);

const activeCollectionMeta = computed(() => {
  const found = collections.value.find((c) => c.name === activeSubTab.value);
  return found || { name: activeSubTab.value, label: activeSubTab.value, group: 'Lainnya', description: '', count: 0 };
});

const activeTableColumns = computed<TableCol[]>(() => {
  if (TABLE_COLUMNS[activeSubTab.value]) return TABLE_COLUMNS[activeSubTab.value];
  const first = collectionItems.value[0];
  if (!first) return [{ key: 'id', label: 'ID', type: 'mono' }];
  const keys = Object.keys(first).filter((k) => typeof first[k] !== 'object' || first[k] === null).slice(0, 6);
  return keys.map((k) => ({
    key: k,
    label: k.replace(/_/g, ' '),
    type: k === 'id' ? 'mono' : (k.includes('price') || k.includes('budget') ? 'currency' : 'text')
  }));
});

const currentFormSchema = computed(() => FORM_SCHEMAS[activeSubTab.value] || []);
const hasStructuredFields = computed(() => currentFormSchema.value.length > 0);

const actionableAlerts = computed(() => {
  if (!overview.value) return [];
  const alerts: any[] = [];
  if (overview.value.stats.low_stock_count > 0) {
    alerts.push({
      title: `${overview.value.stats.low_stock_count} Stok Saprotan Menipis`,
      subtitle: 'Segera pantau gudang pupuk/benih petani yang di bawah batas minimum.',
      icon: AlertTriangle,
      borderClass: 'border-rose-200 hover:border-rose-400',
      iconBg: 'bg-rose-100 text-rose-700',
      action: () => navigateToCollection('inventory')
    });
  }
  if (overview.value.stats.unread_notifications > 0) {
    alerts.push({
      title: `${overview.value.stats.unread_notifications} Notifikasi Belum Dibaca`,
      subtitle: 'Tinjau antrean notifikasi kolaborasi atau kirim pengumuman siaran.',
      icon: Bell,
      borderClass: 'border-amber-200 hover:border-amber-400',
      iconBg: 'bg-amber-100 text-amber-700',
      action: () => navigateToCollection('notifications')
    });
  }
  alerts.push({
    title: `${overview.value.stats.total_diagnoses} Laporan Diagnosa Agri AI`,
    subtitle: 'Tinjau hasil klasifikasi penyakit daun padi dan validasi citra lapangan.',
    icon: Sparkles,
    borderClass: 'border-teal-200 hover:border-teal-400',
    iconBg: 'bg-teal-100 text-teal-700',
    action: () => navigateToCollection('diagnoses')
  });
  return alerts.slice(0, 3);
});

const allCommands = computed(() => {
  const cmds: { id: string; label: string; subtitle: string; category: string; run: () => void }[] = [
    { id: 'act_broadcast', label: 'Kirim Broadcast Notifikasi', subtitle: 'Kirim pengumuman ke semua petani atau akun tertentu', category: 'Aksi Cepat', run: () => openBroadcastModal() },
    { id: 'act_backup', label: 'Unduh Backup Database JSON', subtitle: 'Ekspor seluruh 18 koleksi database AgriBuddy', category: 'Aksi Cepat', run: () => handleExportDb() },
    { id: 'mod_overview', label: 'Beranda / Overview', subtitle: 'Ringkasan metrik dan peringatan sistem', category: 'Menu', run: () => selectModule('overview') },
    { id: 'mod_db', label: 'Database Explorer & Backup', subtitle: 'Lihat seluruh 18 koleksi database mentah', category: 'Sistem', run: () => { activeModuleId.value = 'system'; selectSubTab('db_explorer'); } }
  ];
  for (const col of collections.value) {
    cmds.push({
      id: `col_${col.name}`,
      label: col.label,
      subtitle: `${col.description} (${col.count} data)`,
      category: col.group,
      run: () => navigateToCollection(col.name)
    });
  }
  return cmds;
});

const filteredCommands = computed(() => {
  const q = commandQuery.value.trim().toLowerCase();
  if (!q) return allCommands.value.slice(0, 10);
  return allCommands.value.filter(
    (c) => c.label.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
  );
});

// ==================== HELPERS ====================
function getCollectionCount(colName: string): number {
  return collections.value.find((c) => c.name === colName)?.count ?? 0;
}

function getModuleBadgeCount(modId: string): number {
  if (modId === 'overview') return 0;
  const mod = MAIN_MODULES.find((m) => m.id === modId);
  if (!mod?.tabs) return 0;
  return mod.tabs.reduce((sum, t) => sum + (t.id === 'db_explorer' ? 0 : getCollectionCount(t.id)), 0);
}

function formatCellValue(item: any, col: TableCol): string {
  if (col.type === 'address') {
    const parts = [
      item.address,
      item.subdistrict,
      item.district,
      item.city,
      item.province
    ].filter((p) => typeof p === 'string' && p.trim().length > 0);
    if (parts.length > 0) return parts.join(', ');
    return item.village || '-';
  }
  const val = item[col.key] !== undefined && item[col.key] !== null && item[col.key] !== ''
    ? item[col.key]
    : (col.fallbackKey ? item[col.fallbackKey] : '-');
  if (val === undefined || val === null || val === '') return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function getSeverityClass(severity?: string): string {
  if (severity === 'Aman') return 'bg-emerald-100 text-emerald-800';
  if (severity === 'Tidak Valid') return 'bg-amber-100 text-amber-800';
  if (severity === 'Tinggi') return 'bg-rose-100 text-rose-800';
  return 'bg-sky-100 text-sky-800';
}

function getBadgeClass(key: string, val: any): string {
  const s = String(val || '').toLowerCase();
  if (key === 'severity') return getSeverityClass(String(val));
  if (s.includes('active') || s.includes('selesai') || s.includes('aman') || s.includes('tersimpan')) return 'bg-emerald-100 text-emerald-800';
  if (s.includes('tidak valid') || s.includes('pending') || s.includes('draft')) return 'bg-amber-100 text-amber-800';
  if (s.includes('tinggi') || s.includes('reject') || s.includes('batal')) return 'bg-rose-100 text-rose-800';
  return 'bg-slate-100 text-slate-700';
}

// ==================== NAVIGATION ====================
async function selectModule(modId: string) {
  activeModuleId.value = modId;
  searchQuery.value = '';
  mobileMenuOpen.value = false;
  if (modId === 'overview') {
    await initializeBackoffice();
    return;
  }
  const mod = MAIN_MODULES.find((m) => m.id === modId);
  const firstTab = mod?.tabs?.[0]?.id || 'users';
  await selectSubTab(firstTab);
}

async function selectSubTab(tabId: string) {
  activeSubTab.value = tabId;
  searchQuery.value = '';
  if (tabId === 'db_explorer') {
    await initializeBackoffice();
  } else {
    await loadCollectionData(tabId);
  }
}

async function navigateToCollection(colName: string) {
  const parentMod = MAIN_MODULES.find((m) => m.tabs?.some((t) => t.id === colName));
  if (parentMod) {
    activeModuleId.value = parentMod.id;
    await selectSubTab(colName);
  } else {
    activeModuleId.value = 'system';
    await selectSubTab(colName);
  }
}

function openCommandPalette() {
  commandQuery.value = '';
  isCommandOpen.value = true;
  nextTick(() => commandInputRef.value?.focus());
}

function runCommand(cmd: { run: () => void }) {
  isCommandOpen.value = false;
  cmd.run();
}

function executeFirstCommand() {
  if (filteredCommands.value.length > 0) {
    runCommand(filteredCommands.value[0]);
  }
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (isAdminAuth.value) openCommandPalette();
  }
}

// ==================== API ACTIONS ====================
function openAdminUserSpace() {
  const token = getAdminToken();
  loginAsAdmin({
    username: loginForm.value.username || 'admin',
    name: 'Administrator AgriBuddy',
    token
  });
  router.push('/admin-space');
}

async function handleAdminLogin() {
  loginError.value = null;
  if (!loginForm.value.passcode.trim()) {
    loginError.value = 'Silakan masukkan passcode Administrator.';
    return;
  }
  try {
    isLoggingIn.value = true;
    const res = await adminApi.login(loginForm.value.username, loginForm.value.passcode);
    loginAsAdmin({
      username: res.admin?.username || 'admin',
      name: res.admin?.name || 'Administrator AgriBuddy',
      token: res.token
    });
    isAdminAuth.value = true;
    loginForm.value.passcode = '';
    await initializeBackoffice();
  } catch (err: any) {
    loginError.value = err.message || 'Login gagal.';
  } finally {
    isLoggingIn.value = false;
  }
}

async function handleAdminLogout() {
  const confirmed = await showConfirm({
    title: 'Keluar dari Backoffice?',
    text: 'Sesi Administrator Anda akan diakhiri.',
    confirmButtonText: 'Ya, Keluar',
    isDanger: true
  });
  if (!confirmed) return;
  await adminApi.logout();
  logoutUserState();
  isAdminAuth.value = false;
  overview.value = null;
  collections.value = [];
  collectionItems.value = [];
}

async function initializeBackoffice() {
  try {
    isLoading.value = true;
    const [ov, cols] = await Promise.all([adminApi.getOverview(), adminApi.getCollections()]);
    overview.value = ov;
    collections.value = cols;
  } catch (err: any) {
    if (err.message?.includes('Sesi') || err.message?.includes('ditolak')) {
      isAdminAuth.value = false;
    } else {
      await showError('Gagal Memuat Backoffice', err.message);
    }
  } finally {
    isLoading.value = false;
  }
}

async function loadCollectionData(colName: string) {
  try {
    isLoading.value = true;
    const res = await adminApi.getCollectionItems(colName, searchQuery.value);
    collectionItems.value = res.items || [];
    const target = collections.value.find((c) => c.name === colName);
    if (target && !searchQuery.value) target.count = res.total;
  } catch (err: any) {
    if (err.message?.includes('Sesi')) {
      isAdminAuth.value = false;
    } else {
      await showError('Gagal Memuat Data', err.message);
    }
  } finally {
    isLoading.value = false;
  }
}

function debouncedSearch() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (activeModuleId.value !== 'overview' && activeSubTab.value !== 'db_explorer') {
      loadCollectionData(activeSubTab.value);
    }
  }, 300);
}

async function refreshCurrentView() {
  if (activeModuleId.value === 'overview' || activeSubTab.value === 'db_explorer') {
    await initializeBackoffice();
  } else {
    await Promise.all([
      loadCollectionData(activeSubTab.value),
      adminApi.getCollections().then((cols) => { collections.value = cols; }).catch(() => {})
    ]);
  }
}

// ==================== CRUD MODAL ====================
function openCreateModal() {
  editorMode.value = 'create';
  editingItemId.value = '';
  editorError.value = null;
  const defaults: Record<string, any> = {};
  for (const field of currentFormSchema.value) {
    defaults[field.key] = field.defaultValue !== undefined ? field.defaultValue : '';
  }
  if (activeSubTab.value === 'users') {
    editorDomicile.value = {
      address: '',
      province: '',
      city: '',
      district: '',
      subdistrict: '',
      village: '',
    };
    defaults.address = '';
    defaults.province = '';
    defaults.city = '';
    defaults.district = '';
    defaults.subdistrict = '';
    defaults.village = '';
  }
  formModel.value = defaults;
  rawJsonText.value = JSON.stringify(defaults, null, 2);
  editorInputMode.value = hasStructuredFields.value ? 'form' : 'json';
  isEditorOpen.value = true;
}

function openEditModal(item: any) {
  editorMode.value = 'edit';
  editingItemId.value = item.id;
  editorError.value = null;
  const clone = JSON.parse(JSON.stringify(item));
  if (activeSubTab.value === 'users') {
    delete clone.pin;
    delete clone.has_pin;
    delete clone.phone_hash;
  }
  formModel.value = clone;
  if (activeSubTab.value === 'users') {
    editorDomicile.value = {
      address: clone.address || '',
      province: clone.province || '',
      city: clone.city || '',
      district: clone.district || '',
      subdistrict: clone.subdistrict || '',
      village: clone.village || '',
      latitude: clone.latitude,
      longitude: clone.longitude,
    };
  }
  rawJsonText.value = JSON.stringify(clone, null, 2);
  editorInputMode.value = hasStructuredFields.value ? 'form' : 'json';
  isEditorOpen.value = true;
}

function switchEditorInputMode(mode: 'form' | 'json') {
  editorError.value = null;
  if (mode === 'json') {
    rawJsonText.value = JSON.stringify(formModel.value, null, 2);
    editorInputMode.value = 'json';
  } else {
    try {
      const parsed = JSON.parse(rawJsonText.value);
      formModel.value = parsed;
      if (activeSubTab.value === 'users') {
        editorDomicile.value = {
          address: parsed.address || '',
          province: parsed.province || '',
          city: parsed.city || '',
          district: parsed.district || '',
          subdistrict: parsed.subdistrict || '',
          village: parsed.village || '',
          latitude: parsed.latitude,
          longitude: parsed.longitude,
        };
      }
      editorInputMode.value = 'form';
    } catch {
      editorError.value = 'Format JSON tidak valid. Perbaiki sintaks sebelum beralih ke Form.';
    }
  }
}

function closeEditorModal() {
  isEditorOpen.value = false;
  editorError.value = null;
}

async function handleSaveRecord() {
  editorError.value = null;
  let payload: Record<string, any>;

  if (editorInputMode.value === 'json') {
    try {
      payload = JSON.parse(rawJsonText.value);
    } catch {
      editorError.value = 'Sintaks JSON tidak valid. Mohon periksa tanda kutip dan koma.';
      return;
    }
  } else {
    for (const field of currentFormSchema.value) {
      if (field.required && (formModel.value[field.key] === undefined || formModel.value[field.key] === '')) {
        editorError.value = `Field "${field.label}" wajib diisi.`;
        return;
      }
    }
    payload = { ...formModel.value };
    for (const field of currentFormSchema.value) {
      if (field.type === 'number' && payload[field.key] !== '' && payload[field.key] !== undefined) {
        payload[field.key] = Number(payload[field.key]);
      }
    }
  }

  try {
    isSaving.value = true;
    if (editorMode.value === 'create') {
      await adminApi.createItem(activeSubTab.value, payload);
      closeEditorModal();
      await showSuccess('Data Ditambahkan', 'Konten baru berhasil disimpan.');
    } else {
      await adminApi.updateItem(activeSubTab.value, editingItemId.value, payload);
      closeEditorModal();
      await showSuccess('Perubahan Disimpan', 'Data konten berhasil diperbarui.');
    }
    await refreshCurrentView();
  } catch (err: any) {
    editorError.value = err.message || 'Gagal menyimpan data.';
  } finally {
    isSaving.value = false;
  }
}

async function handleDeleteItem(item: any) {
  const confirmed = await showConfirm({
    title: 'Hapus Data Ini?',
    text: `Data ID "${item.id}" pada "${activeCollectionMeta.value.label}" akan dihapus permanen.`,
    confirmButtonText: 'Ya, Hapus Permanen',
    isDanger: true
  });
  if (!confirmed) return;

  try {
    await adminApi.deleteItem(activeSubTab.value, item.id);
    await showSuccess('Berhasil Dihapus', 'Data telah dihapus dari sistem.');
    await refreshCurrentView();
  } catch (err: any) {
    await showError('Gagal Menghapus', err.message);
  }
}

// ==================== BROADCAST & EXPORT ====================
async function openBroadcastModal() {
  broadcastForm.value = { target_user_id: 'ALL', title: '', message: '' };
  isBroadcastOpen.value = true;
  try {
    const res = await adminApi.getCollectionItems('users');
    allUsersForSelect.value = res.items || [];
  } catch {
    allUsersForSelect.value = [];
  }
}

async function handleSendBroadcast() {
  try {
    isSendingBroadcast.value = true;
    const res = await adminApi.sendBroadcast(broadcastForm.value);
    isBroadcastOpen.value = false;
    await showSuccess('Broadcast Terkirim!', res.message);
    await refreshCurrentView();
  } catch (err: any) {
    await showError('Gagal Mengirim Broadcast', err.message);
  } finally {
    isSendingBroadcast.value = false;
  }
}

async function handleExportDb() {
  try {
    await adminApi.exportDatabase();
  } catch (err: any) {
    await showError('Gagal Ekspor', err.message);
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown);
  if (isAdminAuth.value) {
    initializeBackoffice();
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown);
});
</script>

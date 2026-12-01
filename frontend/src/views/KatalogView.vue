<template>
  <PageLayout variant="wide">
    <!-- Header Banner -->
    <PageBanner
      badge="Ekosistem Kemitraan Tani"
      title="Direktori Layanan & Saprotan Tani"
      :description="`Temukan jasa olah tanah, irigasi, tenaga kerja, pupuk, dan layanan pascapanen di sekitar ${userGpsLocation || 'lokasi Anda'}. Hubungi penyedia langsung via WhatsApp.`"
    >
      <!-- Action Buttons: Switcher, Pasang Layanan Baru & Deteksi Lokasi -->
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <!-- Tab Switcher: Semua Direktori vs Layanan Saya -->
        <div class="inline-flex p-1 rounded-2xl bg-black/25 border border-white/15">
          <button
            @click="viewMode = 'all'"
            type="button"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
            :class="viewMode === 'all' ? 'bg-white text-[#324d1d] shadow-xs' : 'text-white/80 hover:text-white'"
          >
            Semua Direktori
          </button>
          <button
            @click="viewMode = 'mine'"
            type="button"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            :class="viewMode === 'mine' ? 'bg-white text-[#324d1d] shadow-xs' : 'text-white/80 hover:text-white'"
          >
            <span>Layanan Saya</span>
            <span
              class="text-[10px] px-1.5 py-0.2 rounded-full"
              :class="viewMode === 'mine' ? 'bg-[#99c30c]/25 text-[#324d1d]' : 'bg-white/20 text-white'"
            >
              {{ myServices.length }}
            </span>
          </button>
        </div>

        <button
          @click="openCreateModal"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#99c30c] hover:bg-[#99c30c]/85 text-[#1a2b0d] font-bold text-xs shadow-lg shadow-[#324d1d]/40 transition-all active:scale-95 cursor-pointer"
        >
          <Plus :size="15" />
          <span>Pasang Layanan Mandiri</span>
        </button>

        <!-- Real-Time Location Indicator & Refresh Button -->
        <button
          @click="detectUserGpsLocation"
          :disabled="isDetectingUserGps"
          type="button"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          title="Perbarui lokasi Anda saat ini"
        >
          <Loader2 v-if="isDetectingUserGps" :size="14" class="animate-spin text-[#99c30c]" />
          <Navigation v-else :size="14" class="text-[#99c30c]" />
          <span class="max-w-[240px] truncate">
            {{
              isDetectingUserGps
                ? 'Mendeteksi lokasi...'
                : userGpsLocation
                  ? userGpsLocation
                  : 'Gunakan Lokasi Saya'
            }}
          </span>
        </button>
      </div>
    </PageBanner>

    <!-- Search & Filter Controls -->
    <div class="space-y-4">
      <!-- Search Input -->
      <div class="relative">
        <Search :size="18" class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          v-model="searchQuery"
          @input="handleSearch"
          type="text"
          placeholder="Cari layanan traktor, pompa air, pupuk subsidi, regu cangkul..."
          class="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#99c30c] shadow-xs"
        />
      </div>

      <!-- Category Filter Pills -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          v-for="cat in categories"
          :key="cat.id"
          @click="selectCategory(cat.id)"
          class="px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
          :class="selectedCategory === cat.id
            ? 'bg-[#324d1d] text-white shadow-md'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'"
        >
          {{ cat.label }}
        </button>
      </div>
    </div>

    <!-- Service Catalog Grid (3 Kolom di Layar Lebar) -->
    <div v-if="loading" class="py-16 text-center">
      <div class="inline-block w-8 h-8 border-4 border-[#99c30c]/30 border-t-[#324d1d] rounded-full animate-spin"></div>
      <p class="text-sm font-bold text-slate-500 mt-2">Memuat direktori layanan ekosistem...</p>
    </div>

    <div v-else-if="displayedServices.length === 0" class="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-2">
      <h3 class="text-base font-bold text-slate-800 mt-2">
        {{ viewMode === 'mine' ? 'Anda Belum Memasang Layanan' : 'Layanan Tidak Ditemukan' }}
      </h3>
      <p class="text-xs text-slate-500 max-w-sm mx-auto">
        {{
          viewMode === 'mine'
            ? 'Klik tombol "Pasang Layanan Mandiri" di atas untuk mulai menawarkan jasa atau produk tani Anda.'
            : 'Belum ada layanan yang cocok dengan kata kunci pencarian, kategori, atau jangkauan wilayah Anda.'
        }}
      </p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <div
        v-for="service in displayedServices"
        :key="service.id"
        class="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
      >
        <div>
          <!-- Thumbnail Image Header -->
          <div class="relative h-44 w-full overflow-hidden bg-slate-100">
            <img
              :src="getServiceThumbnail(service)"
              :alt="service.title"
              @error="onThumbnailError($event, service.category)"
              loading="lazy"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <!-- Subtle dark gradient for badge legibility -->
            <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/25 pointer-events-none"></div>

            <!-- Top Badges: Category & Promo -->
            <div class="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
              <span class="px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase tracking-wider bg-white/95 text-[#324d1d] shadow-xs backdrop-blur-xs">
                {{ service.category_label || service.category }}
              </span>
              <span
                v-if="service.promo_tag"
                class="px-2.5 py-1 rounded-xl text-[10px] font-extrabold bg-[#fed701] text-[#1a2b0d] shadow-xs"
              >
                {{ service.promo_tag }}
              </span>
            </div>

            <!-- Bottom Price Overlay Badge -->
            <div class="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
              <div class="bg-[#324d1d]/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl border border-white/15 shadow-sm">
                <span class="text-[10px] font-bold text-[#99c30c] mr-1">Rp</span>
                <span class="text-sm font-extrabold">{{ (service.price || 0).toLocaleString('id-ID') }}</span>
                <span class="text-[10px] font-medium text-slate-200 ml-1">{{ service.price_unit }}</span>
              </div>

              <!-- Distance Badge if GPS coordinates exist -->
              <span
                v-if="getDistanceLabel(service)"
                class="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-black/60 text-white backdrop-blur-xs flex items-center gap-1"
              >
                <MapPin :size="11" class="text-[#99c30c]" />
                {{ getDistanceLabel(service) }}
              </span>
            </div>
          </div>

          <!-- Card Body -->
          <div class="p-5 pb-3 space-y-3">
            <!-- Service Title -->
            <h3 class="text-base font-bold text-slate-800 leading-snug group-hover:text-[#324d1d] transition-colors line-clamp-2">
              {{ service.title }}
            </h3>

            <!-- Provider Info, Location & Service Radius -->
            <div class="bg-[#fff2d9] p-2.5 rounded-xl border border-slate-100 space-y-1">
              <div class="flex items-center justify-between gap-2 text-xs text-slate-600">
                <div class="flex items-center gap-1.5 min-w-0">
                  <MapPin :size="13" class="text-[#324d1d] shrink-0" />
                  <span class="font-bold text-slate-800 shrink-0">{{ service.provider_name }}</span>
                  <span class="text-slate-300 shrink-0">•</span>
                  <span class="truncate" :title="service.location">{{ service.location }}</span>
                </div>
                <a
                  v-if="service.latitude && service.longitude"
                  :href="`https://www.google.com/maps?q=${service.latitude},${service.longitude}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-[10px] font-bold text-[#324d1d] hover:underline shrink-0"
                  title="Buka titik lokasi di Google Maps"
                >
                  Peta
                </a>
              </div>
              <div v-if="service.service_radius_km !== undefined" class="flex items-center gap-1.5 text-[10px] font-bold text-[#324d1d]">
                <span>Jangkauan Layanan:</span>
                <span class="px-1.5 py-0.5 rounded-md bg-[#99c30c]/25 text-[#324d1d]">
                  {{ service.service_radius_km > 0 ? `Radius ${service.service_radius_km} km` : 'Semua Wilayah' }}
                </span>
              </div>
            </div>

            <!-- Description -->
            <p class="text-xs text-slate-600 leading-relaxed line-clamp-3">
              {{ service.description }}
            </p>

            <!-- Tags -->
            <div v-if="service.tags && service.tags.length > 0" class="flex flex-wrap gap-1.5 pt-0.5">
              <span
                v-for="(tag, idx) in service.tags"
                :key="idx"
                class="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600"
              >
                #{{ tag }}
              </span>
            </div>
          </div>
        </div>

        <!-- Action Footer: Owner Edit/Delete OR Direct WhatsApp -->
        <div class="px-5 pb-5 pt-3 mt-1 border-t border-slate-100 space-y-2">
          <div v-if="isMyService(service)" class="grid grid-cols-2 gap-2">
            <button
              @click="openEditModal(service)"
              type="button"
              class="py-2 px-3 rounded-xl bg-[#fff2d9] hover:bg-[#fed701]/35 text-[#324d1d] border border-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <Pencil :size="13" />
              <span>Edit Jasa</span>
            </button>
            <button
              @click="handleDeleteService(service)"
              type="button"
              class="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <Trash2 :size="13" />
              <span>Hapus</span>
            </button>
          </div>
          <a
            v-else
            :href="getWhatsAppUrl(service)"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full py-2.5 px-4 rounded-xl bg-[#324d1d]/90 hover:bg-[#324d1d] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 text-center cursor-pointer"
          >
            <Phone :size="15" />
            <span>Hubungi via WhatsApp</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Modal: Pasang Layanan Baru -->
    <BaseModal v-if="showCreateModal" animate>
      <div class="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto border border-slate-100">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 class="text-base font-bold text-slate-800">
              {{ editingServiceId ? 'Edit Layanan Saya' : 'Pasang Layanan Mandiri' }}
            </h3>
            <p class="text-xs text-slate-500">
              {{
                editingServiceId
                  ? 'Perbarui detail, tarif, foto thumbnail, atau radius jangkauan layanan Anda'
                  : 'Tawarkan jasa atau sarana tani Anda ke ekosistem petani sekitar'
              }}
            </p>
          </div>
          <button @click="showCreateModal = false" class="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer">
            <X :size="18" />
          </button>
        </div>

        <form @submit.prevent="handleCreateService" class="space-y-3.5 text-xs font-semibold">
          <!-- Thumbnail Image Preview & Upload -->
          <div class="space-y-2">
            <label class="block text-slate-700 font-bold">Gambar Thumbnail Layanan</label>
            <div class="relative h-36 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                :src="previewThumbnailUrl"
                alt="Pratinjau Thumbnail"
                @error="onThumbnailError($event, newService.category)"
                class="w-full h-full object-cover"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
              <div class="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span class="text-[10px] text-white/95 font-bold bg-black/45 px-2 py-0.5 rounded-lg backdrop-blur-xs">
                  {{ newService.image_url ? 'Foto Kustom' : 'Otomatis sesuai kategori' }}
                </span>
                <label class="cursor-pointer bg-white hover:bg-[#fff2d9] text-[#324d1d] font-bold text-[11px] px-3 py-1.5 rounded-xl shadow-sm flex items-center gap-1.5 transition-all active:scale-95">
                  <ImagePlus :size="13" />
                  <span>Unggah Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    @change="handleThumbnailFileUpload"
                  />
                </label>
              </div>
            </div>
            <input
              v-model="newService.image_url"
              type="text"
              placeholder="Atau tempel URL gambar (opsional, kosongkan untuk gambar otomatis)"
              class="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
            />
          </div>

          <div>
            <label class="block text-slate-700 mb-1 font-bold">Judul Layanan / Produk</label>
            <input
              v-model="newService.title"
              required
              placeholder="Contoh: Sewa Traktor Quick Olah Tanah 8.5 HP"
              class="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-slate-700 mb-1 font-bold">Kategori</label>
              <select
                v-model="newService.category"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#99c30c] cursor-pointer bg-white"
              >
                <option value="JASA_TRAKTOR">Jasa Olah Tanah</option>
                <option value="JASA_PENGAIRAN">Jasa Pengairan</option>
                <option value="JASA_TENAGA_KERJA">Tenaga Kerja Tani</option>
                <option value="SAPROTAN">Pupuk & Benih</option>
                <option value="PASCA_PANEN">Jasa Pasca Panen</option>
              </select>
            </div>
            <div>
              <label class="block text-slate-700 mb-1 font-bold">Nomor WhatsApp Aktif</label>
              <input
                v-model="newService.phone"
                required
                placeholder="08123456789"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-slate-700 mb-1 font-bold">Tarif Biaya (Rp)</label>
              <input
                v-model.number="newService.price"
                type="number"
                required
                min="0"
                placeholder="1200000"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
              />
            </div>
            <div>
              <label class="block text-slate-700 mb-1 font-bold">Satuan Unit</label>
              <input
                v-model="newService.price_unit"
                required
                placeholder="/ Hektar atau / Hari"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
              />
            </div>
          </div>

          <!-- Lokasi & Radius Layanan + Domisili Bertingkat + Peta Interaktif -->
          <div class="space-y-2.5">
            <DomicilePicker
              :key="domicilePickerKey"
              v-model="serviceDomicile"
              label="Lokasi Layanan"
              addressPlaceholder="Nama jalan, dusun, RT/RW, patokan lokasi layanan..."
            >
              <template #actions>
                <button
                  @click="applyProfileAddress"
                  :disabled="isLoadingProfileAddress"
                  type="button"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white hover:bg-emerald-50 text-[#324d1d] border border-[#324d1d]/30 text-[11px] font-bold active:scale-95 transition-all cursor-pointer disabled:opacity-60"
                >
                  <Loader2 v-if="isLoadingProfileAddress" :size="11" class="animate-spin" />
                  <UserCheck v-else :size="11" />
                  <span>{{ isLoadingProfileAddress ? 'Memuat...' : 'Gunakan Alamat Profil' }}</span>
                </button>
                <button
                  @click="showModalMap = !showModalMap"
                  type="button"
                  class="bg-white hover:bg-slate-100 text-[#324d1d] border border-slate-200 text-[11px] font-bold py-1 px-2.5 rounded-xl cursor-pointer transition-all"
                >
                  {{ showModalMap ? 'Tutup Peta' : 'Pilih di Peta' }}
                </button>
              </template>
            </DomicilePicker>

            <div
              v-if="profileAddressHint"
              class="text-[11px] font-semibold text-[#324d1d] bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-1.5"
            >
              {{ profileAddressHint }}
            </div>

            <div
              v-if="newService.latitude && newService.longitude"
              class="text-[10px] font-semibold text-[#324d1d] flex items-center gap-1 px-1"
            >
              <MapPin :size="11" />
              <span>Titik koordinat: {{ newService.latitude.toFixed(5) }}, {{ newService.longitude.toFixed(5) }}</span>
            </div>

            <div v-if="showModalMap" class="pt-1">
              <FarmlandMapPicker
                :initialLat="newService.latitude || userGpsCoords?.lat || -7.2504"
                :initialLon="newService.longitude || userGpsCoords?.lon || 112.7512"
                :initialLabel="newService.location"
                :embedded="true"
                :showHeader="false"
                @update:coordinates="onModalMapCoordinatesUpdated"
              />
            </div>

            <!-- Radius Layanan -->
            <div class="bg-[#fff2d9]/60 border border-slate-200 rounded-2xl p-3 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <label class="text-slate-700 font-bold text-xs">Radius Layanan (Jangkauan Wilayah)</label>
                <span class="text-[11px] font-extrabold text-[#324d1d]">
                  {{ newService.service_radius_km > 0 ? `${newService.service_radius_km} km` : 'Semua Wilayah' }}
                </span>
              </div>
              <div class="flex items-center gap-2">
                <div class="relative flex-1">
                  <input
                    v-model.number="newService.service_radius_km"
                    type="number"
                    min="0"
                    max="500"
                    placeholder="15"
                    class="w-full px-3 py-1.5 pr-10 rounded-xl border border-slate-200 bg-white text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
                  />
                  <span class="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">km</span>
                </div>
                <div class="flex items-center gap-1 flex-wrap">
                  <button
                    v-for="r in [5, 10, 25, 50, 0]"
                    :key="r"
                    type="button"
                    @click="newService.service_radius_km = r"
                    class="px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer"
                    :class="
                      newService.service_radius_km === r
                        ? 'bg-[#324d1d] text-white border-[#324d1d]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    "
                  >
                    {{ r === 0 ? 'Bebas' : `${r} km` }}
                  </button>
                </div>
              </div>
              <p class="text-[10px] text-slate-500 font-medium leading-snug">
                Batasan radius wilayah agar layanan Anda dapat ditemukan oleh petani lain di sekitar lokasi. Isi 0 (Bebas) untuk menjangkau semua wilayah.
              </p>
            </div>
          </div>

          <div>
            <label class="block text-slate-700 mb-1 font-bold">Deskripsi Layanan & Fasilitas</label>
            <textarea
              v-model="newService.description"
              rows="3"
              required
              placeholder="Rincian spesifikasi alat, operator berpengalaman, jaminan pekerjaan rapi..."
              class="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#99c30c]"
            ></textarea>
          </div>

          <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              @click="showCreateModal = false"
              class="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="px-5 py-2 rounded-xl bg-[#324d1d]/90 hover:bg-[#324d1d] text-white font-bold shadow-md cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
            >
              <Loader2 v-if="isSubmitting" :size="14" class="animate-spin" />
              <span>{{
                isSubmitting
                  ? 'Menyimpan...'
                  : editingServiceId
                    ? 'Simpan Perubahan'
                    : 'Terbitkan Layanan'
              }}</span>
            </button>
          </div>
        </form>
      </div>
    </BaseModal>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { api, EcosystemServiceItem } from '@/services/api';
import { useUserState } from '@/services/userState';
import { showSuccess, showError, showConfirm } from '@/utils/swal';
import { Search, Plus, Phone, X, MapPin, Navigation, Loader2, ImagePlus, Pencil, Trash2, UserCheck } from 'lucide-vue-next';
import BaseModal from '@/components/ui/BaseModal.vue';
import PageBanner from '@/components/ui/PageBanner.vue';
import PageLayout from '@/components/layout/PageLayout.vue';
import FarmlandMapPicker from '@/components/FarmlandMapPicker.vue';
import DomicilePicker, { type DomicileValue } from '@/components/ui/DomicilePicker.vue';
import { reverseGeocodeDetailed, composeDomicileLabel } from '@/utils/locationHelper';

const { currentPersona, currentUserId } = useUserState();

const services = ref<EcosystemServiceItem[]>([]);
const myServices = ref<EcosystemServiceItem[]>([]);
const viewMode = ref<'all' | 'mine'>('all');
const editingServiceId = ref<string | null>(null);
const loading = ref(false);
const isSubmitting = ref(false);
const searchQuery = ref('');
const selectedCategory = ref('SEMUA');
const showCreateModal = ref(false);
const showModalMap = ref(false);

// GPS & Domicile State
const userGpsLocation = ref('');
const userGpsCoords = ref<{ lat: number; lon: number } | null>(null);
const isDetectingUserGps = ref(false);
const isLoadingProfileAddress = ref(false);
const profileAddressHint = ref('');
const domicilePickerKey = ref(0);

const serviceDomicile = ref<DomicileValue>({
  address: '',
  province: '',
  city: '',
  district: '',
  subdistrict: '',
  village: '',
});

const DEFAULT_CATEGORY_THUMBNAILS: Record<string, string> = {
  JASA_TRAKTOR: 'https://images.unsplash.com/photo-1594771804886-a933bb2d609b?auto=format&fit=crop&w=600&q=80',
  JASA_PENGAIRAN: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=600&q=80',
  JASA_TENAGA_KERJA: 'https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=600&q=80',
  SAPROTAN: 'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&w=600&q=80',
  HASIL_PANEN: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80',
  PASCA_PANEN: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=600&q=80',
};

const categories = [
  { id: 'SEMUA', label: 'Semua Layanan' },
  { id: 'JASA_TRAKTOR', label: 'Jasa Olah Tanah' },
  { id: 'JASA_PENGAIRAN', label: 'Pompa & Irigasi' },
  { id: 'JASA_TENAGA_KERJA', label: 'Tenaga Kerja' },
  { id: 'SAPROTAN', label: 'Kios Pupuk & Benih' },
  { id: 'PASCA_PANEN', label: 'Pasca Panen' },
];

const newService = ref({
  title: '',
  category: 'JASA_TRAKTOR',
  price: 0,
  price_unit: '/ Hektar',
  location: '',
  address: '',
  province: '',
  city: '',
  district: '',
  subdistrict: '',
  latitude: undefined as number | undefined,
  longitude: undefined as number | undefined,
  service_radius_km: 15,
  phone: '08123456789',
  image_url: '',
  description: '',
  tags: ['Mitra Lokal', 'Cepat & Rapi'],
});

watch(
  serviceDomicile,
  (val) => {
    newService.value.address = val.address || '';
    newService.value.province = val.province || '';
    newService.value.city = val.city || '';
    newService.value.district = val.district || '';
    newService.value.subdistrict = val.subdistrict || '';
    const summary = composeDomicileLabel(val);
    if (summary) {
      newService.value.location = summary;
    } else if (val.village) {
      newService.value.location = val.village;
    }
    if (val.latitude !== undefined) newService.value.latitude = val.latitude;
    if (val.longitude !== undefined) newService.value.longitude = val.longitude;
  },
  { deep: true }
);

const previewThumbnailUrl = computed(() => {
  return (
    newService.value.image_url?.trim() ||
    DEFAULT_CATEGORY_THUMBNAILS[newService.value.category] ||
    DEFAULT_CATEGORY_THUMBNAILS.JASA_TRAKTOR
  );
});

const getServiceThumbnail = (service: EcosystemServiceItem) => {
  return (
    service.image_url ||
    DEFAULT_CATEGORY_THUMBNAILS[service.category] ||
    DEFAULT_CATEGORY_THUMBNAILS.JASA_TRAKTOR
  );
};

const onThumbnailError = (e: Event, category: string) => {
  const img = e.target as HTMLImageElement;
  const fallback = DEFAULT_CATEGORY_THUMBNAILS[category] || DEFAULT_CATEGORY_THUMBNAILS.JASA_TRAKTOR;
  if (img.src !== fallback) {
    img.src = fallback;
  }
};

// Reverse Geocode koordinat GPS menjadi alamat nyata (Desa/Kelurahan, Kecamatan, Kabupaten)
const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1`
    );
    const data = await resp.json();
    if (data && data.address) {
      const a = data.address;
      const village = a.village || a.suburb || a.hamlet || a.neighbourhood || a.town || '';
      const district = a.city_district || a.subdistrict || a.municipality || '';
      const regency = a.county || a.city || a.state_district || a.state || '';
      const parts = [village, district, regency].filter(Boolean);
      if (parts.length > 0) {
        return Array.from(new Set(parts)).slice(0, 3).join(', ');
      }
      if (data.display_name) {
        return data.display_name.split(',').slice(0, 3).join(',').trim();
      }
    }
  } catch (err) {
    console.warn('Reverse geocode gagal:', err);
  }
  return `Koordinat GPS (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
};

const detectUserGpsLocation = () => {
  if (!navigator.geolocation) return;
  isDetectingUserGps.value = true;
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      userGpsCoords.value = { lat, lon };
      userGpsLocation.value = await reverseGeocode(lat, lon);
      isDetectingUserGps.value = false;
      fetchServices();
    },
    () => {
      isDetectingUserGps.value = false;
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
};

const applyProfileAddress = async () => {
  isLoadingProfileAddress.value = true;
  profileAddressHint.value = '';
  try {
    const profile = await api.getProfile();
    const hasAddress = Boolean(
      profile.province ||
      profile.city ||
      profile.district ||
      profile.subdistrict ||
      profile.address ||
      profile.village
    );
    if (!hasAddress) {
      profileAddressHint.value = 'Alamat profil belum diisi. Lengkapi di halaman Profil Usahatani atau pilih wilayah secara manual.';
      return;
    }

    serviceDomicile.value = {
      address: profile.address || '',
      province: profile.province || '',
      city: profile.city || '',
      district: profile.district || '',
      subdistrict: profile.subdistrict || '',
      village: profile.village || composeDomicileLabel(profile),
      latitude: profile.latitude,
      longitude: profile.longitude,
    };
    if (profile.latitude && profile.longitude) {
      newService.value.latitude = profile.latitude;
      newService.value.longitude = profile.longitude;
    }
    newService.value.location = composeDomicileLabel(serviceDomicile.value) || profile.village || '';
    domicilePickerKey.value++;
    profileAddressHint.value = `Alamat profil diterapkan: ${newService.value.location || profile.address}`;
  } catch (err: any) {
    showError('Gagal Memuat Profil', err.message || 'Tidak dapat mengambil alamat dari profil Anda.');
  } finally {
    isLoadingProfileAddress.value = false;
  }
};

const onModalMapCoordinatesUpdated = async (data: { lat: number; lon: number; label: string }) => {
  newService.value.latitude = data.lat;
  newService.value.longitude = data.lon;
  newService.value.location = data.label;
  profileAddressHint.value = '';
  const detailed = await reverseGeocodeDetailed(data.lat, data.lon);
  if (detailed) {
    serviceDomicile.value = {
      address: detailed.address || serviceDomicile.value.address || '',
      province: detailed.province || '',
      city: detailed.city || '',
      district: detailed.district || '',
      subdistrict: detailed.subdistrict || '',
      village: detailed.label || data.label,
      latitude: data.lat,
      longitude: data.lon,
    };
    domicilePickerKey.value++;
  }
};

// Hitung jarak Haversine (km) antara posisi GPS user dan layanan
const getDistanceLabel = (service: EcosystemServiceItem): string => {
  if (!userGpsCoords.value || !service.latitude || !service.longitude) return '';
  const R = 6371;
  const dLat = ((service.latitude - userGpsCoords.value.lat) * Math.PI) / 180;
  const dLon = ((service.longitude - userGpsCoords.value.lon) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((userGpsCoords.value.lat * Math.PI) / 180) *
      Math.cos((service.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distKm = R * c;
  if (distKm < 1) return `${Math.round(distKm * 1000)} m`;
  return `${distKm.toFixed(1)} km`;
};

// Kompresi foto upload ke JPEG ringan agar cepat tersimpan
const handleThumbnailFileUpload = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 800;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        newService.value.image_url = canvas.toDataURL('image/jpeg', 0.78);
      } else {
        newService.value.image_url = String(reader.result || '');
      }
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
};

const isMyService = (service: EcosystemServiceItem) => {
  const uid = currentUserId.value;
  if (!uid) return false;
  return service.provider_id === uid;
};

const displayedServices = computed(() => {
  if (viewMode.value === 'mine') {
    return myServices.value.filter((s) => {
      if (selectedCategory.value !== 'SEMUA' && s.category !== selectedCategory.value) return false;
      if (searchQuery.value.trim()) {
        const q = searchQuery.value.toLowerCase();
        return (
          (s.title || '').toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q) ||
          (s.location || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }
  return services.value;
});

const openCreateModal = () => {
  editingServiceId.value = null;
  showModalMap.value = false;
  profileAddressHint.value = '';
  newService.value = {
    title: '',
    category: 'JASA_TRAKTOR',
    price: 0,
    price_unit: '/ Hektar',
    location: userGpsLocation.value || '',
    address: '',
    province: '',
    city: '',
    district: '',
    subdistrict: '',
    latitude: userGpsCoords.value?.lat,
    longitude: userGpsCoords.value?.lon,
    service_radius_km: 15,
    phone: (currentPersona.value as any)?.whatsapp_number || '08123456789',
    image_url: '',
    description: '',
    tags: ['Mitra Lokal', 'Cepat & Rapi'],
  };
  serviceDomicile.value = {
    address: '',
    province: '',
    city: '',
    district: '',
    subdistrict: '',
    village: userGpsLocation.value || '',
    latitude: userGpsCoords.value?.lat,
    longitude: userGpsCoords.value?.lon,
  };
  domicilePickerKey.value++;
  showCreateModal.value = true;
};

const openEditModal = (service: EcosystemServiceItem) => {
  editingServiceId.value = service.id;
  showModalMap.value = false;
  profileAddressHint.value = '';
  newService.value = {
    title: service.title || '',
    category: service.category || 'JASA_TRAKTOR',
    price: Number(service.price) || 0,
    price_unit: service.price_unit || '/ Hektar',
    location: service.location || '',
    address: service.address || '',
    province: service.province || '',
    city: service.city || '',
    district: service.district || '',
    subdistrict: service.subdistrict || '',
    latitude: service.latitude,
    longitude: service.longitude,
    service_radius_km: service.service_radius_km !== undefined ? Number(service.service_radius_km) : 15,
    phone: service.phone || (currentPersona.value as any)?.whatsapp_number || '08123456789',
    image_url: service.image_url || '',
    description: service.description || '',
    tags: service.tags?.length ? [...service.tags] : ['Mitra Lokal', 'Cepat & Rapi'],
  };
  serviceDomicile.value = {
    address: service.address || '',
    province: service.province || '',
    city: service.city || '',
    district: service.district || '',
    subdistrict: service.subdistrict || '',
    village: service.location || '',
    latitude: service.latitude,
    longitude: service.longitude,
  };
  domicilePickerKey.value++;
  showCreateModal.value = true;
};

const fetchServices = async () => {
  loading.value = true;
  try {
    const [allRes, mineRes] = await Promise.all([
      api.getCatalogServices(
        selectedCategory.value,
        searchQuery.value,
        userGpsCoords.value?.lat,
        userGpsCoords.value?.lon
      ),
      api.getMyServices().catch(() => []),
    ]);
    services.value = allRes;
    myServices.value = mineRes;
  } catch (err) {
    console.error('Error fetching catalog services:', err);
  } finally {
    loading.value = false;
  }
};

const selectCategory = (catId: string) => {
  selectedCategory.value = catId;
  fetchServices();
};

let searchTimer: any = null;
const handleSearch = () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchServices();
  }, 350);
};

const getWhatsAppUrl = (service: EcosystemServiceItem) => {
  const rawPhone = (service.phone || '628123456789').replace(/\D/g, '');
  const cleanPhone = rawPhone.startsWith('0') ? '62' + rawPhone.substring(1) : rawPhone;
  const lokasiSaya = userGpsLocation.value || currentPersona.value?.location || 'Lokasi saya saat ini';
  const message =
    `Halo ${service.provider_name}, saya dari platform AgriBuddy ingin menanyakan ketersediaan layanan:\n` +
    `Layanan: ${service.title}\n` +
    `Tarif: Rp ${(service.price || 0).toLocaleString('id-ID')} ${service.price_unit}\n` +
    `Lokasi saya: ${lokasiSaya}\n\n` +
    `Apakah ada jadwal yang tersedia untuk pengerjaan/pemesanan? Terima kasih.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
};

const handleCreateService = async () => {
  const computedLocation =
    composeDomicileLabel(serviceDomicile.value) ||
    serviceDomicile.value.address?.trim() ||
    newService.value.location?.trim() ||
    '';

  if (!computedLocation) {
    showError(
      'Lokasi Layanan Kosong',
      'Silakan pilih wilayah layanan, tekan "Gunakan Alamat Profil", atau gunakan tombol "Lokasi Saya".'
    );
    return;
  }

  try {
    isSubmitting.value = true;
    const payload = {
      ...newService.value,
      location: computedLocation,
      image_url:
        newService.value.image_url?.trim() ||
        DEFAULT_CATEGORY_THUMBNAILS[newService.value.category] ||
        DEFAULT_CATEGORY_THUMBNAILS.JASA_TRAKTOR,
    };

    if (editingServiceId.value) {
      await api.updateService(editingServiceId.value, payload);
      showCreateModal.value = false;
      editingServiceId.value = null;
      await fetchServices();
      showSuccess('Perubahan Tersimpan', 'Data layanan Anda berhasil diperbarui.');
    } else {
      await api.createService(payload);
      showCreateModal.value = false;
      await fetchServices();
      showSuccess('Layanan Diterbitkan', 'Layanan Anda berhasil ditambahkan ke Direktori Layanan!');
    }
  } catch (err: any) {
    showError(
      editingServiceId.value ? 'Gagal Memperbarui' : 'Gagal Menambahkan',
      err.message || 'Gagal menyimpan layanan'
    );
  } finally {
    isSubmitting.value = false;
  }
};

const handleDeleteService = async (service: EcosystemServiceItem) => {
  const confirmed = await showConfirm({
    title: `Hapus "${service.title}"?`,
    text: 'Layanan ini akan dihapus permanen dari Direktori Layanan.',
    confirmButtonText: 'Ya, Hapus',
    cancelButtonText: 'Batal',
    isDanger: true,
  });
  if (!confirmed) return;

  try {
    await api.deleteService(service.id);
    await fetchServices();
    showSuccess('Layanan Dihapus', `"${service.title}" berhasil dihapus dari direktori.`);
  } catch (err: any) {
    showError('Gagal Menghapus', err.message || 'Gagal menghapus layanan');
  }
};

onMounted(() => {
  fetchServices();
  detectUserGpsLocation();
});
</script>

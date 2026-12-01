<template>
  <div class="space-y-3 bg-[#fff2d9]/60 border border-slate-200 rounded-2xl p-3.5">
    <!-- Header + Tombol Deteksi Lokasi Otomatis -->
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <div class="flex items-center gap-1.5">
        <MapPin :size="14" class="text-[#324d1d]" />
        <span class="text-xs font-bold text-slate-800">{{ label || 'Domisili & Alamat Lengkap' }}</span>
      </div>
      <div class="flex items-center gap-1.5 flex-wrap">
        <slot name="actions"></slot>
        <button
          type="button"
          @click="handleAutoDetect"
          :disabled="isDetecting"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#324d1d]/90 hover:bg-[#324d1d] text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer disabled:opacity-60"
        >
          <Loader2 v-if="isDetecting" :size="12" class="animate-spin" />
          <Navigation v-else :size="12" />
          <span>{{ isDetecting ? 'Mendeteksi...' : 'Lokasi Saya' }}</span>
        </button>
      </div>
    </div>

    <!-- Dropdown Bertingkat Wilayah Resmi Indonesia -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <!-- Provinsi -->
      <div>
        <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Provinsi</label>
        <select
          v-if="provinces.length > 0"
          v-model="selectedProvinceId"
          @change="onProvinceChange"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d] cursor-pointer"
        >
          <option value="">-- Pilih Provinsi --</option>
          <option v-for="p in provinces" :key="p.id" :value="p.id">
            {{ formatTitleCase(p.name) }}
          </option>
        </select>
        <input
          v-else
          :value="modelValue.province"
          @input="updateField('province', ($event.target as HTMLInputElement).value)"
          type="text"
          placeholder="Contoh: Jawa Barat"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d]"
        />
      </div>

      <!-- Kota / Kabupaten -->
      <div>
        <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kota / Kabupaten</label>
        <select
          v-if="regencies.length > 0"
          v-model="selectedRegencyId"
          @change="onRegencyChange"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d] cursor-pointer"
        >
          <option value="">-- Pilih Kota / Kab --</option>
          <option v-for="r in regencies" :key="r.id" :value="r.id">
            {{ formatTitleCase(r.name) }}
          </option>
        </select>
        <input
          v-else
          :value="modelValue.city"
          @input="updateField('city', ($event.target as HTMLInputElement).value)"
          type="text"
          placeholder="Contoh: Kota Depok"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d]"
        />
      </div>

      <!-- Kecamatan -->
      <div>
        <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kecamatan</label>
        <select
          v-if="districts.length > 0"
          v-model="selectedDistrictId"
          @change="onDistrictChange"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d] cursor-pointer"
        >
          <option value="">-- Pilih Kecamatan --</option>
          <option v-for="d in districts" :key="d.id" :value="d.id">
            {{ formatTitleCase(d.name) }}
          </option>
        </select>
        <input
          v-else
          :value="modelValue.district"
          @input="updateField('district', ($event.target as HTMLInputElement).value)"
          type="text"
          placeholder="Contoh: Cinere"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d]"
        />
      </div>

      <!-- Kelurahan / Desa -->
      <div>
        <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kelurahan / Desa</label>
        <select
          v-if="villages.length > 0"
          v-model="selectedVillageId"
          @change="onVillageChange"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d] cursor-pointer"
        >
          <option value="">-- Pilih Kelurahan / Desa --</option>
          <option v-for="v in villages" :key="v.id" :value="v.id">
            {{ formatTitleCase(v.name) }}
          </option>
        </select>
        <input
          v-else
          :value="modelValue.subdistrict"
          @input="updateField('subdistrict', ($event.target as HTMLInputElement).value)"
          type="text"
          placeholder="Contoh: Gandul"
          class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d]"
        />
      </div>
    </div>

    <!-- Alamat Lengkap (Jl. / Dusun / RT / RW) -->
    <div>
      <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Alamat Lengkap (Jalan / Dusun / RT / RW)</label>
      <input
        :value="modelValue.address"
        @input="updateField('address', ($event.target as HTMLInputElement).value)"
        type="text"
        placeholder="Contoh: Jl. Raya Gandul No. 12, RT 02/RW 04"
        class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#324d1d]"
      />
    </div>

    <p v-if="detectHint" class="text-[10px] font-semibold text-[#324d1d]">
      {{ detectHint }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { MapPin, Navigation, Loader2 } from 'lucide-vue-next';
import {
  getProvinces,
  getRegencies,
  getDistricts,
  getVillages,
  findBestRegionMatch,
  formatTitleCase,
  composeDomicileLabel,
  detectRealLocation,
  type RegionOption,
} from '@/utils/locationHelper';

export interface DomicileValue {
  address: string;
  province: string;
  city: string;
  district: string;
  subdistrict: string;
  village: string;
  latitude?: number;
  longitude?: number;
}

const props = defineProps<{
  modelValue: DomicileValue;
  label?: string;
  autoDetect?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', val: DomicileValue): void;
}>();

const provinces = ref<RegionOption[]>([]);
const regencies = ref<RegionOption[]>([]);
const districts = ref<RegionOption[]>([]);
const villages = ref<RegionOption[]>([]);

const selectedProvinceId = ref('');
const selectedRegencyId = ref('');
const selectedDistrictId = ref('');
const selectedVillageId = ref('');

const isDetecting = ref(false);
const detectHint = ref('');

const emitUpdated = (partial: Partial<DomicileValue>) => {
  const next: DomicileValue = {
    ...props.modelValue,
    ...partial,
  };
  next.village = composeDomicileLabel({
    subdistrict: next.subdistrict,
    district: next.district,
    city: next.city,
    province: next.province,
  });
  emit('update:modelValue', next);
};

const updateField = (key: keyof DomicileValue, value: string) => {
  emitUpdated({ [key]: value });
};

const syncDropdownsFromNames = async (
  provName?: string,
  cityName?: string,
  distName?: string,
  subdistName?: string
) => {
  if (provinces.value.length === 0) {
    provinces.value = await getProvinces();
  }
  const matchedProv = provName ? findBestRegionMatch(provinces.value, provName) : undefined;
  if (!matchedProv) return;

  selectedProvinceId.value = matchedProv.id;
  regencies.value = await getRegencies(matchedProv.id);

  const matchedCity = cityName ? findBestRegionMatch(regencies.value, cityName) : undefined;
  if (!matchedCity) return;

  selectedRegencyId.value = matchedCity.id;
  districts.value = await getDistricts(matchedCity.id);

  const matchedDist = distName ? findBestRegionMatch(districts.value, distName) : undefined;
  if (!matchedDist) return;

  selectedDistrictId.value = matchedDist.id;
  villages.value = await getVillages(matchedDist.id);

  const matchedVill = subdistName ? findBestRegionMatch(villages.value, subdistName) : undefined;
  if (matchedVill) {
    selectedVillageId.value = matchedVill.id;
  }
};

const onProvinceChange = async () => {
  const prov = provinces.value.find((p) => p.id === selectedProvinceId.value);
  selectedRegencyId.value = '';
  selectedDistrictId.value = '';
  selectedVillageId.value = '';
  regencies.value = selectedProvinceId.value ? await getRegencies(selectedProvinceId.value) : [];
  districts.value = [];
  villages.value = [];

  emitUpdated({
    province: prov ? formatTitleCase(prov.name) : '',
    city: '',
    district: '',
    subdistrict: '',
  });
};

const onRegencyChange = async () => {
  const reg = regencies.value.find((r) => r.id === selectedRegencyId.value);
  selectedDistrictId.value = '';
  selectedVillageId.value = '';
  districts.value = selectedRegencyId.value ? await getDistricts(selectedRegencyId.value) : [];
  villages.value = [];

  emitUpdated({
    city: reg ? formatTitleCase(reg.name) : '',
    district: '',
    subdistrict: '',
  });
};

const onDistrictChange = async () => {
  const dist = districts.value.find((d) => d.id === selectedDistrictId.value);
  selectedVillageId.value = '';
  villages.value = selectedDistrictId.value ? await getVillages(selectedDistrictId.value) : [];

  emitUpdated({
    district: dist ? formatTitleCase(dist.name) : '',
    subdistrict: '',
  });
};

const onVillageChange = () => {
  const vill = villages.value.find((v) => v.id === selectedVillageId.value);
  emitUpdated({
    subdistrict: vill ? formatTitleCase(vill.name) : '',
  });
};

const handleAutoDetect = async () => {
  isDetecting.value = true;
  detectHint.value = '';
  const loc = await detectRealLocation();
  if (!loc) {
    detectHint.value = 'Lokasi tidak terdeteksi otomatis. Silakan pilih provinsi hingga kelurahan secara manual.';
    isDetecting.value = false;
    return;
  }

  if (provinces.value.length === 0) {
    provinces.value = await getProvinces();
  }

  // Cocokkan hasil reverse-geocode ke data wilayah resmi Kemendagri
  let finalProv = loc.province;
  let finalCity = loc.city;
  let finalDist = loc.district;
  let finalSubdist = loc.subdistrict;

  const matchedProv = findBestRegionMatch(provinces.value, loc.province);
  if (matchedProv) {
    selectedProvinceId.value = matchedProv.id;
    finalProv = formatTitleCase(matchedProv.name);
    regencies.value = await getRegencies(matchedProv.id);

    const matchedCity = findBestRegionMatch(regencies.value, loc.city);
    if (matchedCity) {
      selectedRegencyId.value = matchedCity.id;
      finalCity = formatTitleCase(matchedCity.name);
      districts.value = await getDistricts(matchedCity.id);

      const matchedDist = findBestRegionMatch(districts.value, loc.district);
      if (matchedDist) {
        selectedDistrictId.value = matchedDist.id;
        finalDist = formatTitleCase(matchedDist.name);
        villages.value = await getVillages(matchedDist.id);

        const matchedVill = findBestRegionMatch(villages.value, loc.subdistrict);
        if (matchedVill) {
          selectedVillageId.value = matchedVill.id;
          finalSubdist = formatTitleCase(matchedVill.name);
        }
      }
    }
  }

  emitUpdated({
    address: loc.address || props.modelValue.address || '',
    province: finalProv,
    city: finalCity,
    district: finalDist,
    subdistrict: finalSubdist,
    latitude: loc.lat,
    longitude: loc.lon,
  });

  detectHint.value = `Lokasi terdeteksi: ${composeDomicileLabel({
    subdistrict: finalSubdist,
    district: finalDist,
    city: finalCity,
  })}`;
  isDetecting.value = false;
};

watch(
  () => [props.modelValue.province, props.modelValue.city, props.modelValue.district, props.modelValue.subdistrict],
  ([p, c, d, s]) => {
    if (p && !selectedProvinceId.value) {
      syncDropdownsFromNames(p, c, d, s);
    }
  }
);

onMounted(async () => {
  provinces.value = await getProvinces();
  if (props.modelValue.province) {
    await syncDropdownsFromNames(
      props.modelValue.province,
      props.modelValue.city,
      props.modelValue.district,
      props.modelValue.subdistrict
    );
  } else if (props.autoDetect && !props.modelValue.city && !props.modelValue.subdistrict) {
    handleAutoDetect();
  }
});
</script>

export interface DetectedLocation {
  label: string;
  address: string;
  subdistrict: string; // Kelurahan / Desa
  district: string;    // Kecamatan
  city: string;        // Kota / Kabupaten
  province: string;    // Provinsi
  lat: number;
  lon: number;
}

export interface RegionOption {
  id: string;
  name: string;
}

const REGION_API_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/api';
const regionCache = new Map<string, RegionOption[]>();

async function fetchRegionList(endpoint: string): Promise<RegionOption[]> {
  if (regionCache.has(endpoint)) {
    return regionCache.get(endpoint)!;
  }
  try {
    const resp = await fetch(`${REGION_API_BASE}/${endpoint}`);
    if (!resp.ok) return [];
    const data = await resp.json();
    if (Array.isArray(data)) {
      regionCache.set(endpoint, data);
      return data;
    }
  } catch {
    // fallback offline
  }
  return [];
}

export const getProvinces = () => fetchRegionList('provinces.json');
export const getRegencies = (provinceId: string) =>
  provinceId ? fetchRegionList(`regencies/${provinceId}.json`) : Promise.resolve([]);
export const getDistricts = (regencyId: string) =>
  regencyId ? fetchRegionList(`districts/${regencyId}.json`) : Promise.resolve([]);
export const getVillages = (districtId: string) =>
  districtId ? fetchRegionList(`villages/${districtId}.json`) : Promise.resolve([]);

const PROVINCE_EN_TO_ID: Record<string, string> = {
  'WEST JAVA': 'JAWA BARAT',
  'CENTRAL JAVA': 'JAWA TENGAH',
  'EAST JAVA': 'JAWA TIMUR',
  'SPECIAL CAPITAL REGION OF JAKARTA': 'DKI JAKARTA',
  'JAKARTA': 'DKI JAKARTA',
  'SPECIAL REGION OF YOGYAKARTA': 'DI YOGYAKARTA',
  'YOGYAKARTA': 'DI YOGYAKARTA',
  'NORTH SUMATRA': 'SUMATERA UTARA',
  'WEST SUMATRA': 'SUMATERA BARAT',
  'SOUTH SUMATRA': 'SUMATERA SELATAN',
  'WEST KALIMANTAN': 'KALIMANTAN BARAT',
  'CENTRAL KALIMANTAN': 'KALIMANTAN TENGAH',
  'SOUTH KALIMANTAN': 'KALIMANTAN SELATAN',
  'EAST KALIMANTAN': 'KALIMANTAN TIMUR',
  'NORTH KALIMANTAN': 'KALIMANTAN UTARA',
  'NORTH SULAWESI': 'SULAWESI UTARA',
  'CENTRAL SULAWESI': 'SULAWESI TENGAH',
  'SOUTH SULAWESI': 'SULAWESI SELATAN',
  'SOUTHEAST SULAWESI': 'SULAWESI TENGGARA',
  'WEST SULAWESI': 'SULAWESI BARAT',
  'WEST NUSA TENGGARA': 'NUSA TENGGARA BARAT',
  'EAST NUSA TENGGARA': 'NUSA TENGGARA TIMUR',
  'NORTH MALUKU': 'MALUKU UTARA',
  'WEST PAPUA': 'PAPUA BARAT',
  'RIAU ISLANDS': 'KEPULAUAN RIAU',
  'BANGKA BELITUNG ISLANDS': 'KEPULAUAN BANGKA BELITUNG',
};

export function normalizeRegionName(name: string): string {
  const upper = (name || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const mapped = PROVINCE_EN_TO_ID[upper] || upper;
  return mapped
    .replace(/\b(PROVINSI|KABUPATEN|KAB\.|KOTA|KECAMATAN|KEC\.|KELURAHAN|KEL\.|DESA|DAERAH KHUSUS IBUKOTA|DKI|DI)\b/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatTitleCase(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bDki\b/g, 'DKI')
    .replace(/\bDi\b/g, 'DI');
}

export function findBestRegionMatch(
  options: RegionOption[],
  query: string
): RegionOption | undefined {
  const normQuery = normalizeRegionName(query);
  if (!normQuery || options.length === 0) return undefined;

  // 1. Exact normalized match
  const exact = options.find((o) => normalizeRegionName(o.name) === normQuery);
  if (exact) return exact;

  // 2. Partial contains match
  const partial = options.find((o) => {
    const n = normalizeRegionName(o.name);
    return n.includes(normQuery) || normQuery.includes(n);
  });
  return partial;
}

export function composeDomicileLabel(parts: {
  subdistrict?: string;
  district?: string;
  city?: string;
  province?: string;
}): string {
  const list = [parts.subdistrict, parts.district, parts.city].filter((p) => p && p.trim());
  if (list.length > 0) return list.join(', ');
  return parts.province || '';
}

export async function reverseGeocodeDetailed(
  lat: number,
  lon: number
): Promise<DetectedLocation> {
  let address = '';
  let subdistrict = '';
  let district = '';
  let city = '';
  let province = '';

  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=id`
    );
    const data = await resp.json();
    if (data && data.address) {
      const a = data.address;
      const roadParts = [a.road || a.pedestrian || a.residential, a.house_number, a.neighbourhood]
        .filter(Boolean);
      address = roadParts.join(', ');
      subdistrict = a.village || a.suburb || a.hamlet || a.quarter || '';
      district = a.city_district || a.subdistrict || a.municipality || '';
      city = a.city || a.county || a.town || a.state_district || '';
      province = a.state || a.region || '';

      // Khusus DKI Jakarta / kota tertentu di OSM kadang city kosong & state = Daerah Khusus Ibukota Jakarta
      if (!city && a.city_district && province.toLowerCase().includes('jakarta')) {
        city = 'Jakarta';
      }
    }
  } catch {
    // fallback ke koordinat
  }

  const label =
    composeDomicileLabel({ subdistrict, district, city, province }) ||
    `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

  return {
    label,
    address,
    subdistrict,
    district,
    city,
    province,
    lat,
    lon,
  };
}

export async function reverseGeocodeCoords(lat: number, lon: number): Promise<string> {
  const res = await reverseGeocodeDetailed(lat, lon);
  return res.label;
}

export function detectRealLocation(timeoutMs = 8000): Promise<DetectedLocation | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const detailed = await reverseGeocodeDetailed(lat, lon);
        resolve(detailed);
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs }
    );
  });
}

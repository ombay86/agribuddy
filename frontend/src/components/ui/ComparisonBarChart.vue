<template>
  <div class="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h4 class="text-sm font-bold text-slate-800">{{ title }}</h4>
        <p v-if="subtitle" class="text-[11px] text-slate-500">{{ subtitle }}</p>
      </div>
      <!-- Legend -->
      <div class="flex items-center gap-3 flex-wrap text-[11px] font-bold">
        <span class="flex items-center gap-1.5 text-slate-600">
          <span class="w-3 h-3 rounded-sm bg-[#324d1d]/30 border border-[#324d1d]/50 inline-block"></span>
          {{ primaryLabel }}
        </span>
        <span class="flex items-center gap-1.5 text-[#324d1d]">
          <span class="w-3 h-3 rounded-sm bg-[#99c30c] inline-block"></span>
          {{ secondaryLabel }}
        </span>
        <span v-if="tertiaryLabel" class="flex items-center gap-1.5 text-[#fe8b02]">
          <span class="w-3 h-3 rounded-sm bg-[#fed701] inline-block"></span>
          {{ tertiaryLabel }}
        </span>
      </div>
    </div>

    <div v-if="items.length === 0" class="py-8 text-center text-xs text-slate-400">
      Belum ada data untuk ditampilkan pada grafik.
    </div>

    <!-- Responsive Grouped Bar Chart -->
    <div v-else class="space-y-3">
      <div
        v-for="(item, idx) in items"
        :key="idx"
        class="p-3 rounded-2xl bg-[#fff2d9]/45 border border-slate-100 space-y-2"
      >
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800 truncate">{{ item.label }}</span>
          <span class="text-[10px] font-bold text-slate-500 shrink-0">{{ item.meta || '' }}</span>
        </div>

        <!-- Bar 1: Primary (e.g. Plafon RAB) -->
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <div class="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                class="h-full rounded-full bg-[#324d1d]/40 transition-all duration-700"
                :style="{ width: `${getWidthPct(item.primary)}%` }"
              ></div>
            </div>
            <span class="text-[10px] font-bold text-slate-600 w-24 text-right shrink-0">
              {{ formatCompactRp(item.primary) }}
            </span>
          </div>

          <!-- Bar 2: Secondary (e.g. Realisasi Aktual) -->
          <div class="flex items-center gap-2">
            <div class="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-700"
                :class="item.secondary > item.primary && highlightOverBudget ? 'bg-rose-500' : 'bg-[#99c30c]'"
                :style="{ width: `${getWidthPct(item.secondary)}%` }"
              ></div>
            </div>
            <span
              class="text-[10px] font-extrabold w-24 text-right shrink-0"
              :class="item.secondary > item.primary && highlightOverBudget ? 'text-rose-600' : 'text-[#324d1d]'"
            >
              {{ formatCompactRp(item.secondary) }}
            </span>
          </div>

          <!-- Bar 3 (Optional): Tertiary (e.g. Omzet / Laba) -->
          <div v-if="tertiaryLabel && item.tertiary !== undefined" class="flex items-center gap-2">
            <div class="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                class="h-full rounded-full bg-[#fed701] transition-all duration-700"
                :style="{ width: `${getWidthPct(item.tertiary)}%` }"
              ></div>
            </div>
            <span class="text-[10px] font-extrabold text-[#b45309] w-24 text-right shrink-0">
              {{ formatCompactRp(item.tertiary) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export interface ChartBarItem {
  label: string;
  meta?: string;
  primary: number;
  secondary: number;
  tertiary?: number;
}

const props = withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    primaryLabel: string;
    secondaryLabel: string;
    tertiaryLabel?: string;
    highlightOverBudget?: boolean;
    items: ChartBarItem[];
  }>(),
  {
    highlightOverBudget: true,
  }
);

const maxVal = computed(() => {
  let max = 0;
  for (const item of props.items) {
    max = Math.max(max, item.primary || 0, item.secondary || 0, item.tertiary || 0);
  }
  return max > 0 ? max : 1;
});

const getWidthPct = (val: number) => {
  if (!val || val <= 0) return 0;
  return Math.max(2, Math.min(100, Math.round((val / maxVal.value) * 100)));
};

const formatCompactRp = (val: number) => {
  const num = Number(val) || 0;
  if (num >= 1_000_000) {
    return `Rp ${(num / 1_000_000).toFixed(2).replace('.', ',')} Jt`;
  }
  if (num >= 1_000) {
    return `Rp ${Math.round(num / 1_000).toLocaleString('id-ID')} Rb`;
  }
  return `Rp ${num.toLocaleString('id-ID')}`;
};
</script>

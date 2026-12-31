<script setup>
import { computed } from "vue";
import { toChartPoints } from "../../utils/chart";

const MAX_POINTS = 12;
const WIDTH = 56;
const HEIGHT = 26;
const PADDING = 4;

const props = defineProps({ values: { type: Array, required: true } });

const points = computed(() =>
  toChartPoints(props.values.slice(-MAX_POINTS)).map(({ x, y }) => ({
    x: PADDING + (x / 100) * (WIDTH - PADDING * 2),
    y: PADDING + (y / 100) * (HEIGHT - PADDING * 2),
  })),
);
const line = computed(() => points.value.map(({ x, y }) => `${x},${y}`).join(" "));
const last = computed(() => points.value.at(-1));
</script>

<template>
  <!-- Decorativa: el valor y el cambio ya están escritos al lado -->
  <svg :width="WIDTH" :height="HEIGHT" :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" fill="none" aria-hidden="true">
    <polyline :points="line" stroke="var(--color-text)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    <circle :cx="last.x" :cy="last.y" r="3" fill="var(--color-secondary)" stroke="var(--color-text)" stroke-width="1.5" />
  </svg>
</template>

<style scoped>
svg { flex: none; }
</style>

<script setup>
import { computed, ref } from "vue";
import { toChartPoints } from "../../utils/chart";
import { formatResult, formatShortDate, formatWeekdayDate, formatWeight } from "../../utils/format";

const MAX_POINTS = 30;

const props = defineProps({
  // Registros con dato, del más reciente al más antiguo
  records: { type: Array, required: true },
  metric: { type: String, required: true }, // "weight" | "reps"
});

const shown = computed(() => props.records.slice(0, MAX_POINTS).reverse());
const values = computed(() => shown.value.map((record) => Number(record[props.metric])));
const points = computed(() => toChartPoints(values.value, shown.value.map((record) => new Date(record.created_at).getTime())));
const line = computed(() => points.value.map(({ x, y }) => `${x},${y}`).join(" "));

const formatValue = (value) => (props.metric === "weight" ? formatWeight(value) : `${value} reps`);
const highest = computed(() => Math.max(...values.value));
const lowest = computed(() => Math.min(...values.value));

// Punto elegido con el puntero o el teclado; si no hay ninguno, el más reciente
const selected = ref(null);
const lastIndex = computed(() => shown.value.length - 1);
const activeIndex = computed(() => Math.min(selected.value ?? lastIndex.value, lastIndex.value));
const active = computed(() => ({ record: shown.value[activeIndex.value], point: points.value[activeIndex.value] }));

const selectNearest = (event) => {
  const area = event.currentTarget.getBoundingClientRect();
  const x = ((event.clientX - area.left) / area.width) * 100;
  const distances = points.value.map((point) => Math.abs(point.x - x));
  selected.value = distances.indexOf(Math.min(...distances));
};
const move = (step) => {
  selected.value = Math.min(lastIndex.value, Math.max(0, activeIndex.value + step));
};
</script>

<template>
  <figure class="chart">
    <figcaption>
      <p class="chart__title">{{ metric === "weight" ? "Peso por registro" : "Repeticiones por registro" }}</p>
      <p class="chart__active" aria-live="polite"><strong>{{ formatResult(active.record) }}</strong> {{ formatWeekdayDate(active.record.created_at) }}</p>
    </figcaption>
    <div class="chart__body">
      <div class="chart__scale" aria-hidden="true">
        <span>{{ formatValue(highest) }}</span>
        <span v-if="lowest !== highest">{{ formatValue(lowest) }}</span>
      </div>
      <div
        class="chart__area"
        tabindex="0"
        role="group"
        aria-label="Gráfica. Usa las flechas izquierda y derecha para recorrer los registros"
        @pointermove="selectNearest"
        @pointerdown="selectNearest"
        @pointerleave="selected = null"
        @keydown.left.prevent="move(-1)"
        @keydown.right.prevent="move(1)"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="line" /></svg>
        <span class="chart__cursor" :style="{ left: `${active.point.x}%` }" />
        <span class="chart__dot" :style="{ left: `${active.point.x}%`, top: `${active.point.y}%` }" />
      </div>
    </div>
    <div class="chart__dates" aria-hidden="true">
      <span>{{ formatShortDate(shown[0].created_at) }}</span>
      <span>{{ formatShortDate(shown[lastIndex].created_at) }}</span>
    </div>
    <p v-if="records.length > MAX_POINTS" class="chart__note">Últimos {{ MAX_POINTS }} registros.</p>
  </figure>
</template>

<style scoped>
.chart { display: flex; flex-direction: column; gap: 12px; }
.chart__title { font-size: 13px; font-weight: 500; color: var(--color-text-sub); }
.chart__active { font-size: 15px; color: var(--color-text-sub); }
.chart__active strong { margin-right: 4px; font-size: 22px; font-weight: 700; color: var(--color-text); }
.chart__body { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; }
.chart__scale { display: flex; flex-direction: column; justify-content: space-between; margin: -9px 0; font-size: 13px; line-height: 18px; color: var(--color-text-sub); font-variant-numeric: tabular-nums; }
.chart__area { position: relative; height: 160px; margin-right: 8px; border: solid var(--color-divider); border-width: 1px 0; touch-action: pan-y; cursor: crosshair; }
.chart__area svg { display: block; width: 100%; height: 100%; overflow: visible; }
.chart__area polyline { fill: none; stroke: var(--color-text); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.chart__cursor { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--color-field-border); }
.chart__dot { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border: 2px solid var(--color-text); border-radius: 50%; background: var(--color-secondary); box-shadow: 0 0 0 2px var(--color-surface); }
.chart__dates { display: flex; justify-content: space-between; font-size: 13px; color: var(--color-text-sub); }
.chart__note { font-size: 13px; color: var(--color-text-sub); }
</style>

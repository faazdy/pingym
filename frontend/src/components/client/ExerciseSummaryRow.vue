<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { formatWeight, pluralize } from "../../utils/format";
import Sparkline from "./Sparkline.vue";

const props = defineProps({ summary: { type: Object, required: true } });

const usesWeight = computed(() => props.summary.metric === "weight");
const formatMetric = (value) => (usesWeight.value ? formatWeight(value) : `${value} reps`);
const latestValue = computed(() => props.summary.values.at(-1));
const latestReps = computed(() => Number(props.summary.measured[0]?.reps));
</script>

<template>
  <li>
    <RouterLink :to="`/progress/${summary.exerciseId}`" class="client-row summary">
      <span class="client-row__text">
        <span class="client-row__title">{{ summary.name }}</span>
        <span class="client-sub">{{ summary.muscleGroup || "Sin grupo" }} · {{ pluralize(summary.count, "registro", "registros") }}</span>
      </span>
      <Sparkline v-if="summary.values.length > 1" :values="summary.values" />
      <span class="summary__value">
        <strong>{{ latestValue ? formatMetric(latestValue) : "—" }}</strong>
        <span v-if="summary.change" :class="{ summary__up: summary.change > 0 }">
          <span aria-hidden="true">{{ summary.change > 0 ? "▲" : "▼" }}</span>
          <span class="visually-hidden">{{ summary.change > 0 ? "Subió" : "Bajó" }}</span>
          {{ formatMetric(Math.abs(summary.change)) }}
        </span>
        <span v-else-if="usesWeight && latestReps">{{ latestReps }} reps</span>
      </span>
    </RouterLink>
  </li>
</template>

<style scoped>
.summary { min-height: 72px; }
.summary__value { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; min-width: 64px; font-size: 13px; color: var(--color-text-sub); white-space: nowrap; font-variant-numeric: tabular-nums; }
.summary__value strong { font-size: 17px; font-weight: 600; color: var(--color-text); }
.summary__up { font-weight: 600; color: var(--color-success); }
</style>

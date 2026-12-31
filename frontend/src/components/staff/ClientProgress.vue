<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useLoader } from "../../composables/useLoader";
import { formatResult, formatShortDate, formatWeight, pluralize } from "../../utils/format";
import { summarizeByExercise } from "../../utils/progress";
import LoadState from "../shared/LoadState.vue";
import penguins from "../../assets/images/content/penguins.png";

const HISTORY_STEP = 20;

const props = defineProps({ client: { type: Object, required: true } });
defineEmits(["record"]);

const records = ref([]);
const visibleCount = ref(HISTORY_STEP);
const { loading, error, load, retry } = useLoader(async () => {
  records.value = (await api.get(`/progress/client/${props.client.id}`)).data;
});
onMounted(load);

const formatValue = ({ metric }, value) => (metric === "weight" ? formatWeight(value) : `${value} reps`);

const exercises = computed(() =>
  summarizeByExercise(records.value).map((summary) => {
    const { change, measured, metric, latest } = summary;
    const amount = formatValue(summary, Math.abs(change));
    return {
      id: summary.exerciseId,
      name: summary.name,
      detail: `${summary.muscleGroup || "Sin grupo"} · ${pluralize(summary.count, "registro", "registros")}`,
      value: measured.length ? formatValue(summary, Number(measured[0][metric])) : "Sin dato",
      improved: change > 0,
      note: change !== 0
        ? `${change > 0 ? "▲" : "▼"} ${amount} desde el ${formatShortDate(measured.at(-1).created_at)}`
        : metric === "weight" && Number(latest.reps) > 0 ? `${latest.reps} reps` : "Sin cambios",
    };
  }),
);
</script>

<template>
  <section class="progress ui-card" aria-live="polite">
    <LoadState :loading="loading" :error="error" @retry="retry">
      <template v-if="records.length">
        <h2 class="progress__name">{{ client.name }}</h2>
        <ul class="exercises">
          <li v-for="exercise in exercises" :key="exercise.id" class="exercise">
            <h3>{{ exercise.name }}</h3>
            <p class="ui-hint">{{ exercise.detail }}</p>
            <p class="exercise__value">{{ exercise.value }}</p>
            <p class="ui-hint" :class="{ 'exercise__note--up': exercise.improved }">{{ exercise.note }}</p>
          </li>
        </ul>
        <div>
          <h3 class="history__title">Historial</h3>
          <ul class="history">
            <li v-for="record in records.slice(0, visibleCount)" :key="record.id">
              <span class="ui-hint history__date">{{ formatShortDate(record.created_at) }}</span>
              <span class="history__name">{{ record.exercise_name }}</span>
              <span>{{ formatResult(record) }}</span>
            </li>
          </ul>
          <button v-if="records.length > visibleCount" type="button" class="ui-btn ui-btn--light ui-btn--small" @click="visibleCount += HISTORY_STEP">Ver más</button>
        </div>
      </template>
      <div v-else class="empty">
        <img :src="penguins" alt="" />
        <h2 class="ui-heading">{{ client.name }} aún no tiene registros</h2>
        <p class="ui-sub">Cuando registres su primer peso o repeticiones, aquí verás su avance.</p>
        <button type="button" class="ui-btn ui-btn--small" @click="$emit('record')">Registrar el primero</button>
      </div>
    </LoadState>
  </section>
</template>

<style scoped>
.progress { display: flex; flex-direction: column; gap: 20px; }
.progress__name { font-size: 22px; line-height: 28px; font-weight: 700; overflow-wrap: anywhere; }
.exercises { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr)); gap: 12px; list-style: none; }
.exercise { display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 14px; background: var(--color-surface-alt); overflow-wrap: anywhere; }
.exercise h3 { font-size: 15px; font-weight: 600; }
.exercise__value { margin-top: auto; font-size: 24px; line-height: 28px; font-weight: 700; letter-spacing: -0.02em; }
.exercise__note--up { color: var(--color-ok-text); font-weight: 600; }
.history { list-style: none; font-size: 15px; }
.history__title { margin-bottom: 6px; font-weight: 600; }
.history li { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 8px 4px; }
.history li + li { border-top: 1px solid var(--color-divider); }
.history__date { flex: 0 0 60px; }
.history__name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.empty { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 32px 0; text-align: center; }
.empty img { width: 132px; }
.empty p { max-width: 36ch; }
</style>

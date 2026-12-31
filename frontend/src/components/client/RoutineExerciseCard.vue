<script setup>
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { formatResult, formatShortDate, formatWeight, isToday } from "../../utils/format";
import ProgressForm from "./ProgressForm.vue";

const props = defineProps({
  exercise: { type: Object, required: true },
  canRemove: { type: Boolean, required: true },
});
const emit = defineEmits(["recorded", "remove"]);

const openPanel = ref(null); // "record" | "details"
const toggle = (panel) => (openPanel.value = openPanel.value === panel ? null : panel);

const hasRecord = computed(() => Boolean(props.exercise.last_progress_id));
const recordedToday = computed(() => isToday(props.exercise.last_recorded_at));
const lastResult = computed(() => formatResult({ weight: props.exercise.last_weight, reps: props.exercise.last_reps }));
const target = computed(() => {
  const { sets, reps, suggested_weight: weight } = props.exercise;
  const volume = sets && reps ? `${sets} × ${reps}` : (sets && `${sets} series`) || (reps && `${reps} reps`);
  return [volume, Number(weight) > 0 && formatWeight(weight)].filter(Boolean).join(" · ") || "Sin objetivo";
});

// Se parte del último registro; la primera vez, del objetivo de la rutina
const startValues = computed(() =>
  hasRecord.value
    ? { weight: props.exercise.last_weight, reps: props.exercise.last_reps }
    : { weight: props.exercise.suggested_weight, reps: props.exercise.reps },
);

const onSaved = () => {
  openPanel.value = null;
  emit("recorded");
};
</script>

<template>
  <li class="card">
    <div class="card__summary">
      <div class="card__name">
        <h2>{{ exercise.exercise_name }}</h2>
        <p class="client-sub">{{ exercise.muscle_group || "Sin grupo" }}</p>
      </div>
      <dl class="card__values">
        <div><dt>Objetivo</dt><dd>{{ target }}</dd></div>
        <div :class="{ 'card__value--done': recordedToday }">
          <dt>{{ recordedToday ? "✓ Hoy" : hasRecord ? `Último, ${formatShortDate(exercise.last_recorded_at)}` : "Último" }}</dt>
          <dd>{{ hasRecord ? lastResult : "Sin registros" }}</dd>
        </div>
      </dl>
      <div class="card__actions">
        <button type="button" class="client-btn" :class="{ 'client-btn--light': recordedToday }" :aria-expanded="openPanel === 'record'" :aria-label="`${recordedToday ? 'Corregir' : 'Registrar'} ${exercise.exercise_name}`" @click="toggle('record')">
          {{ recordedToday ? "Corregir" : "Registrar" }}
        </button>
        <button type="button" class="client-btn client-btn--text" :aria-expanded="openPanel === 'details'" :aria-label="`Detalles de ${exercise.exercise_name}`" @click="toggle('details')">Detalles</button>
      </div>
    </div>

    <div v-if="openPanel === 'record'" class="card__panel">
      <p class="client-sub">{{ recordedToday ? "Corrige el registro de hoy." : hasRecord ? `Partimos de tu último registro: ${lastResult}.` : "Será tu primer registro de este ejercicio." }}</p>
      <ProgressForm
        :exercise-id="exercise.exercise_id"
        :record-id="recordedToday ? exercise.last_progress_id : null"
        :weight="startValues.weight"
        :reps="startValues.reps"
        @saved="onSaved"
        @cancel="openPanel = null"
      />
    </div>

    <div v-else-if="openPanel === 'details'" class="card__panel">
      <p>{{ exercise.exercise_description || "Este ejercicio no tiene descripción." }}</p>
      <div class="client-actions card__detail-actions">
        <RouterLink class="client-btn client-btn--light" :to="`/progress/${exercise.exercise_id}`">Ver progreso</RouterLink>
        <button v-if="canRemove" type="button" class="client-btn client-btn--text card__remove" @click="emit('remove')">Quitar de la rutina</button>
      </div>
    </div>
  </li>
</template>

<style scoped>
.card__summary { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.card__name h2 { font-size: 17px; font-weight: 600; overflow-wrap: anywhere; }
.card__values { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.card__values dt { font-size: 13px; color: var(--color-text-sub); }
.card__values dd { font-weight: 500; font-variant-numeric: tabular-nums; }
.card__value--done dt, .card__value--done dd { color: var(--color-success); font-weight: 600; }
.card__actions { display: flex; gap: 8px; }
.card__actions .client-btn:first-child { flex: 1; }
.card__panel { display: flex; flex-direction: column; gap: 14px; padding: 16px; border-top: 1px solid var(--color-divider); background: #fafaf8; }
.card__panel p:not(.client-sub) { font-size: 15px; color: var(--color-text-body); }
.card__detail-actions { flex-wrap: wrap; }
.card__detail-actions .client-btn:first-child { flex: 0 1 auto; }
.card__remove { color: var(--color-error); }

@media (min-width: 900px) {
  .card__summary { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.4fr) auto; align-items: center; gap: 20px; }
  .card__actions .client-btn:first-child { min-width: 116px; }
  .card__panel form { max-width: 420px; }
}
</style>

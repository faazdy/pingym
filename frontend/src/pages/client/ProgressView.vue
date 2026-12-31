<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { formatResult, formatWeekdayDate, isSameDay } from "../../utils/format";
import { groupByMuscle } from "../../utils/exercises";
import { summarizeByExercise } from "../../utils/progress";
import AppDialog from "../../components/client/AppDialog.vue";
import AppIcon from "../../components/client/AppIcon.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import ExerciseSummaryRow from "../../components/client/ExerciseSummaryRow.vue";
import LoadState from "../../components/client/LoadState.vue";
import PageHeader from "../../components/client/PageHeader.vue";
import ProgressForm from "../../components/client/ProgressForm.vue";

const auth = useAuthStore();
const records = ref([]);
const exercises = ref([]);
const mobileView = ref("exercises"); // En escritorio se ven las dos columnas
const showForm = ref(false);
const exerciseId = ref("");

const { loading, error, load, retry } = useLoader(async () => {
  const [progress, catalog] = await Promise.all([
    api.get(`/progress/client/${auth.user.client_profile_id}`),
    api.get("/exercises"),
  ]);
  records.value = progress.data;
  exercises.value = catalog.data;
});
onMounted(load);

const summaries = computed(() => summarizeByExercise(records.value));
const days = computed(() => {
  const groups = [];
  for (const record of records.value) {
    const current = groups.at(-1);
    if (current && isSameDay(current.date, record.created_at)) current.records.push(record);
    else groups.push({ date: record.created_at, records: [record] });
  }
  return groups;
});
// Al elegir un ejercicio ya registrado, el formulario parte de su último valor
const lastRecord = computed(() => records.value.find((record) => record.exercise_id === exerciseId.value));

const openForm = () => {
  exerciseId.value = "";
  showForm.value = true;
};
const onSaved = () => {
  showForm.value = false;
  load();
};
</script>

<template>
  <ClientLayout>
    <div class="page">
      <PageHeader title="Progreso">
        <button type="button" class="client-icon-btn page__create only-mobile" aria-label="Registrar progreso" @click="openForm"><AppIcon name="plus" :stroke-width="2" /></button>
        <button type="button" class="client-btn only-desktop" @click="openForm"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Registrar progreso</button>
      </PageHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div v-if="records.length === 0" class="client-card empty-state">
          <p class="client-sub">Aún no tienes registros. Anota el peso y las repeticiones de un ejercicio para ver cómo avanzas.</p>
          <button type="button" class="client-btn" @click="openForm">Registrar progreso</button>
        </div>
        <template v-else>
          <div class="switch only-mobile" role="group" aria-label="Vista">
            <button type="button" :aria-pressed="mobileView === 'exercises'" @click="mobileView = 'exercises'">Por ejercicio</button>
            <button type="button" :aria-pressed="mobileView === 'history'" @click="mobileView = 'history'">Historial</button>
          </div>
          <div class="columns" :data-view="mobileView">
            <section class="client-section columns__exercises">
              <h2 class="client-label only-desktop">Por ejercicio · último dato</h2>
              <ul class="client-list">
                <ExerciseSummaryRow v-for="summary in summaries" :key="summary.exerciseId" :summary="summary" />
              </ul>
              <p class="client-note">Se compara con tu primer registro. Abre un ejercicio para ver su gráfica y todos sus registros.</p>
            </section>
            <section class="columns__history">
              <h2 class="columns__title only-desktop">Historial</h2>
              <div v-for="day in days" :key="day.date" class="client-section">
                <h3 class="client-label">{{ formatWeekdayDate(day.date) }}</h3>
                <ul class="client-list">
                  <li v-for="record in day.records" :key="record.id" class="client-row history-row">
                    <span class="client-row__text">{{ record.exercise_name }}</span>
                    <span class="client-sub">{{ formatResult(record) }}</span>
                  </li>
                </ul>
              </div>
            </section>
          </div>
        </template>
      </LoadState>
    </div>

    <AppDialog v-if="showForm" title="Registrar progreso" @close="showForm = false">
      <div class="client-field">
        <label for="progress-exercise">Ejercicio</label>
        <select id="progress-exercise" v-model="exerciseId" class="client-input">
          <option value="" disabled>Elige un ejercicio</option>
          <optgroup v-for="group in groupByMuscle(exercises)" :key="group.name" :label="group.name">
            <option v-for="exercise in group.exercises" :key="exercise.id" :value="exercise.id">{{ exercise.name }}</option>
          </optgroup>
        </select>
      </div>
      <ProgressForm v-if="exerciseId" :key="exerciseId" :exercise-id="exerciseId" :weight="lastRecord?.weight" :reps="lastRecord?.reps" @saved="onSaved" @cancel="showForm = false" />
    </AppDialog>
  </ClientLayout>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; max-width: 1040px; }
.page__create { background: var(--color-surface); }
.empty-state { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }

.switch { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 2px; border-radius: 12px; background: var(--color-track); }
.switch button { min-height: 44px; border: 0; border-radius: 10px; background: none; color: var(--color-text); font: 600 15px var(--font-sans); cursor: pointer; }
.switch button[aria-pressed="true"] { background: var(--color-surface); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12); }

.columns__history { display: flex; flex-direction: column; gap: 16px; }
.columns__title { padding: 0 16px; font-size: 17px; font-weight: 600; }
.history-row { min-height: 52px; }

@media (max-width: 899px) {
  .columns[data-view="exercises"] .columns__history,
  .columns[data-view="history"] .columns__exercises { display: none; }
}
@media (min-width: 900px) {
  .page { gap: 28px; }
  .columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); align-items: start; gap: 28px; }
}
</style>

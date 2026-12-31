<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { groupByMuscle } from "../../utils/exercises";
import { normalizeText, pluralize } from "../../utils/format";
import { isOwnRoutine } from "../../utils/routines";
import AddToRoutineDialog from "../../components/client/AddToRoutineDialog.vue";
import AppIcon from "../../components/client/AppIcon.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import ExerciseFormDialog from "../../components/client/ExerciseFormDialog.vue";
import LoadState from "../../components/client/LoadState.vue";
import PageHeader from "../../components/client/PageHeader.vue";
import RoutineFormDialog from "../../components/client/RoutineFormDialog.vue";

const ALL = "Todos";
const MINE = "Míos";

const auth = useAuthStore();
const route = useRoute();
const { showToast } = useToast();

const exercises = ref([]);
const routines = ref([]);
const idsInRoutine = ref(new Set());
const search = ref("");
const filter = ref(ALL);
const exerciseToAdd = ref(null);
const openDialog = ref(null); // "exercise" | "routine" | "add"
const close = () => (openDialog.value = null);

// Con ?routine=<id> se agregan ejercicios a esa rutina
const targetRoutineId = route.query.routine;
const targetRoutine = computed(() => routines.value.find((routine) => routine.id === targetRoutineId));

const { loading, error, load, retry } = useLoader(async () => {
  const [catalog, mine] = await Promise.all([api.get("/exercises"), api.get("/routines/my")]);
  exercises.value = catalog.data;
  routines.value = mine.data.filter((routine) => isOwnRoutine(routine, auth.user));
  if (targetRoutine.value) {
    const { data } = await api.get(`/routines/${targetRoutineId}/exercises`);
    idsInRoutine.value = new Set(data.map((item) => item.exercise_id));
  }
});
onMounted(load);

const isMine = (exercise) => exercise.created_by === auth.user?.id;
const filters = computed(() => [
  ALL,
  ...(exercises.value.some(isMine) ? [MINE] : []),
  ...groupByMuscle(exercises.value).map((group) => group.name),
]);
const groups = computed(() => {
  const text = normalizeText(search.value.trim());
  const matches = groupByMuscle(
    exercises.value.filter(
      (exercise) => normalizeText(exercise.name).includes(text) && (filter.value !== MINE || isMine(exercise)),
    ),
  );
  return [ALL, MINE].includes(filter.value) ? matches : matches.filter((group) => group.name === filter.value);
});
const resultCount = computed(() => groups.value.reduce((total, group) => total + group.exercises.length, 0));

const askToAdd = (exercise) => {
  exerciseToAdd.value = exercise;
  openDialog.value = routines.value.length ? "add" : "routine";
};
const onAdded = (routine) => {
  if (routine.id === targetRoutineId) idsInRoutine.value.add(exerciseToAdd.value.id);
  close();
  showToast(`${exerciseToAdd.value.name} se agregó a ${routine.name}`);
};
// Sin rutinas, primero se crea una y después se sigue agregando el ejercicio
const onRoutineCreated = (routine) => {
  routines.value.push(routine);
  openDialog.value = "add";
};
const onExerciseCreated = (exercise) => {
  close();
  search.value = "";
  filter.value = MINE;
  showToast(`${exercise.name} ya está en tu catálogo`);
  load();
};
</script>

<template>
  <ClientLayout>
    <div class="page">
      <PageHeader
        title="Ejercicios"
        :subtitle="targetRoutine ? `Agregando a ${targetRoutine.name}` : ''"
        :back="targetRoutine ? { to: `/routines/${targetRoutineId}`, label: targetRoutine.name } : auth.hasGym ? { to: '/routines', label: 'Rutinas' } : null"
      >
        <button type="button" class="client-btn client-btn--light only-desktop" @click="openDialog = 'exercise'"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo ejercicio</button>
      </PageHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="filters">
          <input v-model="search" type="search" class="client-input filters__search" aria-label="Buscar ejercicio" placeholder="Buscar ejercicio" />
          <div class="filters__chips" role="group" aria-label="Filtrar por grupo">
            <button v-for="name in filters" :key="name" type="button" class="chip" :aria-pressed="filter === name" @click="filter = name">{{ name }}</button>
          </div>
        </div>

        <p class="client-label" role="status">{{ pluralize(resultCount, "ejercicio", "ejercicios") }}</p>

        <section v-for="group in groups" :key="group.name" class="client-section">
          <h2 class="client-label">{{ group.name }}</h2>
          <ul class="client-list">
            <li v-for="exercise in group.exercises" :key="exercise.id" class="client-row">
              <div class="client-row__text">
                <h3 class="client-row__title exercise__name">{{ exercise.name }}</h3>
                <p v-if="exercise.description" class="client-sub">{{ exercise.description }}</p>
              </div>
              <span v-if="idsInRoutine.has(exercise.id)" class="exercise__added"><AppIcon name="check" :size="18" :stroke-width="2.4" />En la rutina</span>
              <button v-else type="button" class="client-btn client-btn--light exercise__add" :aria-label="`Agregar ${exercise.name}`" @click="askToAdd(exercise)">Agregar</button>
            </li>
          </ul>
        </section>

        <div v-if="resultCount === 0" class="client-card empty-state">
          <p class="client-sub">No encontramos ejercicios con ese nombre. Puedes crear el tuyo.</p>
          <button type="button" class="client-btn" @click="openDialog = 'exercise'">Crear ejercicio</button>
        </div>
        <button v-else type="button" class="client-btn client-btn--light only-mobile" @click="openDialog = 'exercise'"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo ejercicio</button>
      </LoadState>
    </div>

    <ExerciseFormDialog v-if="openDialog === 'exercise'" @saved="onExerciseCreated" @close="close" />
    <RoutineFormDialog v-if="openDialog === 'routine'" @saved="onRoutineCreated" @close="close" />
    <AddToRoutineDialog v-if="openDialog === 'add'" :exercise="exerciseToAdd" :routines="routines" :initial-routine-id="targetRoutine?.id" @added="onAdded" @close="close" />
  </ClientLayout>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 20px; max-width: 820px; }
.filters { display: flex; flex-direction: column; gap: 12px; }
.filters__search { background: var(--color-surface); }
.filters__chips { display: flex; gap: 8px; margin: -4px -16px; padding: 4px 16px; overflow-x: auto; scrollbar-width: none; }
.chip { flex: none; min-height: 44px; padding: 0 16px; border: 1px solid var(--color-field-border); border-radius: 22px; background: var(--color-surface); color: var(--color-text); font: 500 15px var(--font-sans); cursor: pointer; }
.chip[aria-pressed="true"] { border-color: var(--color-text); background: var(--color-text); color: #fff; }
.exercise__name { font-size: 17px; }
.exercise__add { min-height: 44px; font-size: 15px; }
.exercise__added { display: inline-flex; align-items: center; gap: 4px; flex: none; font-size: 15px; font-weight: 600; color: var(--color-success); }
.empty-state { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }

@media (min-width: 900px) {
  .filters__chips { flex-wrap: wrap; margin: 0; padding: 0; }
}
</style>

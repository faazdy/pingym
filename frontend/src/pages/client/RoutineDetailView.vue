<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { isToday } from "../../utils/format";
import { describeRoutine, isOwnRoutine } from "../../utils/routines";
import AppIcon from "../../components/client/AppIcon.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import ConfirmDialog from "../../components/client/ConfirmDialog.vue";
import LoadState from "../../components/client/LoadState.vue";
import OptionsMenu from "../../components/client/OptionsMenu.vue";
import PageHeader from "../../components/client/PageHeader.vue";
import RoutineExerciseCard from "../../components/client/RoutineExerciseCard.vue";
import RoutineFormDialog from "../../components/client/RoutineFormDialog.vue";

const props = defineProps({ routine_id: { type: String, required: true } });

const auth = useAuthStore();
const router = useRouter();
const { showToast } = useToast();

const routine = ref(null);
const exercises = ref([]);
const openDialog = ref(null); // "edit" | "delete" | "remove"
const exerciseToRemove = ref(null);
const close = () => (openDialog.value = null);

const { loading, error, load, retry } = useLoader(async () => {
  const [routines, routineExercises] = await Promise.all([
    api.get("/routines/my"),
    api.get(`/routines/${props.routine_id}/exercises`),
  ]);
  routine.value = routines.data.find((item) => item.id === props.routine_id);
  exercises.value = routineExercises.data;
});
onMounted(load);

const isOwn = computed(() => Boolean(routine.value) && isOwnRoutine(routine.value, auth.user));
const recordedCount = computed(() => exercises.value.filter((item) => isToday(item.last_recorded_at)).length);
const catalogLink = computed(() => ({ path: "/exercises", query: { routine: props.routine_id } }));

const options = [
  { label: "Editar", icon: "edit", action: () => (openDialog.value = "edit") },
  { label: "Eliminar…", icon: "trash", danger: true, action: () => (openDialog.value = "delete") },
];

const askToRemove = (exercise) => {
  exerciseToRemove.value = exercise;
  openDialog.value = "remove";
};
const removeExercise = async () => {
  await api.delete(`/routines/${props.routine_id}/exercises/${exerciseToRemove.value.id}`);
  showToast("Ejercicio quitado de la rutina");
  await load();
};
const deleteRoutine = async () => {
  await api.delete(`/routines/${props.routine_id}`);
  showToast("Rutina eliminada");
  router.replace("/routines");
};
const onEdited = () => {
  close();
  showToast("Rutina actualizada");
  load();
};
</script>

<template>
  <ClientLayout>
    <div class="page">
      <PageHeader
        :title="routine?.name ?? 'Rutina'"
        :subtitle="routine ? describeRoutine(routine, auth.user) : ''"
        :back="{ to: '/routines', label: 'Rutinas' }"
      >
        <template v-if="isOwn">
          <RouterLink class="client-btn only-desktop" :to="catalogLink"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Agregar ejercicios</RouterLink>
          <OptionsMenu label="Opciones de la rutina" :options="options" />
        </template>
      </PageHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <section v-if="exercises.length" class="client-section">
          <p class="client-label" role="status">{{ recordedCount }} de {{ exercises.length }} registrados hoy</p>
          <ul class="client-list">
            <RoutineExerciseCard
              v-for="exercise in exercises"
              :key="exercise.id"
              :exercise="exercise"
              :can-remove="isOwn"
              @recorded="load"
              @remove="askToRemove(exercise)"
            />
          </ul>
        </section>
        <p v-else class="client-card client-sub">
          {{ isOwn ? "Esta rutina está vacía. Agrega ejercicios del catálogo para empezar a registrar tu progreso." : "Tu entrenador aún no ha agregado ejercicios a esta rutina." }}
        </p>
        <RouterLink v-if="isOwn" class="client-btn only-mobile" :class="{ 'client-btn--light': exercises.length }" :to="catalogLink">
          <AppIcon name="plus" :size="18" :stroke-width="2.2" />Agregar ejercicios
        </RouterLink>
      </LoadState>
    </div>

    <RoutineFormDialog v-if="openDialog === 'edit'" :routine="routine" @saved="onEdited" @close="close" />
    <ConfirmDialog
      v-if="openDialog === 'delete'"
      :title="`¿Eliminar ${routine.name}?`"
      message="Se borrará la rutina con su lista de ejercicios. Tus registros de progreso se conservan."
      confirm-label="Eliminar rutina"
      :action="deleteRoutine"
      @close="close"
    />
    <ConfirmDialog
      v-if="openDialog === 'remove'"
      :title="`¿Quitar ${exerciseToRemove.exercise_name}?`"
      message="Saldrá de esta rutina. Tus registros de progreso se conservan."
      confirm-label="Quitar ejercicio"
      :action="removeExercise"
      @close="close"
    />
  </ClientLayout>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 20px; max-width: 960px; }
</style>

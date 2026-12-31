<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { isOwnRoutine } from "../../utils/routines";
import AppDialog from "../../components/client/AppDialog.vue";
import AppIcon from "../../components/client/AppIcon.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import ConfirmDialog from "../../components/client/ConfirmDialog.vue";
import ExerciseFormDialog from "../../components/client/ExerciseFormDialog.vue";
import LoadState from "../../components/client/LoadState.vue";
import PageHeader from "../../components/client/PageHeader.vue";
import RoutineFormDialog from "../../components/client/RoutineFormDialog.vue";
import RoutineRow from "../../components/client/RoutineRow.vue";

const auth = useAuthStore();
const router = useRouter();
const { showToast } = useToast();

const routines = ref([]);
const openDialog = ref(null); // "create" | "routine" | "exercise" | "delete"
const selected = ref(null);

const { loading, error, load, retry } = useLoader(async () => {
  routines.value = (await api.get("/routines/my")).data;
});
onMounted(load);

const ownRoutines = computed(() => routines.value.filter((routine) => isOwnRoutine(routine, auth.user)));
const assignedRoutines = computed(() => routines.value.filter((routine) => !isOwnRoutine(routine, auth.user)));

const open = (dialog, routine = null) => {
  selected.value = routine;
  openDialog.value = dialog;
};
const close = () => (openDialog.value = null);

const onRoutineSaved = (routine) => {
  const isNew = !selected.value;
  close();
  if (isNew) return router.push(`/routines/${routine.id}`);
  showToast("Rutina actualizada");
  load();
};
const onExerciseSaved = (exercise) => {
  close();
  showToast(`${exercise.name} ya está en tu catálogo`);
};
const deleteSelected = async () => {
  await api.delete(`/routines/${selected.value.id}`);
  showToast("Rutina eliminada");
  await load();
};
</script>

<template>
  <ClientLayout>
    <div class="page">
      <PageHeader title="Rutinas">
        <button type="button" class="client-icon-btn page__create only-mobile" aria-label="Crear" @click="open('create')"><AppIcon name="plus" :stroke-width="2" /></button>
        <button type="button" class="client-btn client-btn--light only-desktop" @click="open('exercise')">Nuevo ejercicio</button>
        <button type="button" class="client-btn only-desktop" @click="open('routine')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nueva rutina</button>
      </PageHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <section v-if="auth.hasGym" class="client-section">
          <h2 class="client-label">Asignadas por tu entrenador</h2>
          <ul v-if="assignedRoutines.length" class="client-list">
            <RoutineRow v-for="routine in assignedRoutines" :key="routine.id" :routine="routine" />
          </ul>
          <p v-else class="client-card client-sub">Tu entrenador aún no te ha asignado una rutina.</p>
        </section>

        <section class="client-section">
          <h2 class="client-label">Mis rutinas</h2>
          <template v-if="ownRoutines.length">
            <ul class="client-list">
              <RoutineRow
                v-for="routine in ownRoutines"
                :key="routine.id"
                :routine="routine"
                @add-exercise="router.push({ path: '/exercises', query: { routine: routine.id } })"
                @edit="open('routine', routine)"
                @delete="open('delete', routine)"
              />
            </ul>
            <p class="client-note only-mobile">Desliza una rutina a la izquierda para eliminarla. Dentro de cada rutina puedes agregar ejercicios.</p>
          </template>
          <div v-else class="client-card empty-state">
            <p class="client-sub">Aún no has creado rutinas. Crea una y agrega ejercicios del catálogo.</p>
            <button type="button" class="client-btn" @click="open('routine')">Crear rutina</button>
          </div>
        </section>
      </LoadState>
    </div>

    <AppDialog v-if="openDialog === 'create'" title="¿Qué quieres crear?" @close="close">
      <button type="button" class="client-btn" @click="open('routine')">Nueva rutina</button>
      <button type="button" class="client-btn client-btn--light" @click="open('exercise')">Nuevo ejercicio</button>
    </AppDialog>
    <RoutineFormDialog v-if="openDialog === 'routine'" :routine="selected" @saved="onRoutineSaved" @close="close" />
    <ExerciseFormDialog v-if="openDialog === 'exercise'" @saved="onExerciseSaved" @close="close" />
    <ConfirmDialog
      v-if="openDialog === 'delete'"
      :title="`¿Eliminar ${selected.name}?`"
      message="Se borrará la rutina con su lista de ejercicios. Tus registros de progreso se conservan."
      confirm-label="Eliminar rutina"
      :action="deleteSelected"
      @close="close"
    />
  </ClientLayout>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 24px; max-width: 820px; }
.page__create { background: var(--color-surface); }
.empty-state { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
</style>

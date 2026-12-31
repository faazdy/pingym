<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatTarget } from "../../utils/routines";
import AppIcon from "../../components/shared/AppIcon.vue";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import LoadState from "../../components/shared/LoadState.vue";
import OptionsMenu from "../../components/shared/OptionsMenu.vue";
import PageHeader from "../../components/shared/PageHeader.vue";
import RoutineFormDialog from "../../components/shared/RoutineFormDialog.vue";
import AssignRoutineDialog from "../../components/staff/AssignRoutineDialog.vue";
import DeleteRoutineDialog from "../../components/staff/DeleteRoutineDialog.vue";
import RoutineExerciseDialog from "../../components/staff/RoutineExerciseDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const props = defineProps({ routine_id: { type: String, required: true } });

const auth = useAuthStore();
const router = useRouter();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const routine = ref(null);
const routineExercises = ref([]);
const catalog = ref([]);
const clients = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  const [routineList, exerciseList, catalogList, clientList] = await Promise.all([
    api.get(`/routines/gym/${auth.user.gym_id}`),
    api.get(`/routines/${props.routine_id}/exercises`),
    api.get("/exercises"),
    api.get(`/clients/${auth.user.gym_id}`),
  ]);
  routine.value = routineList.data.find((item) => item.id === props.routine_id);
  routineExercises.value = exerciseList.data;
  catalog.value = catalogList.data;
  clients.value = clientList.data;
});
onMounted(load);

const options = [
  { label: "Asignar a un cliente", icon: "people", action: () => openDialog("assign") },
  { label: "Editar", icon: "edit", action: () => openDialog("edit") },
  { label: "Eliminar…", icon: "trash", danger: true, action: () => openDialog("delete") },
];

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const onDeleted = () => {
  showToast("Rutina eliminada");
  router.replace("/routines");
};
const removeExercise = async () => {
  await api.delete(`/routines/${props.routine_id}/exercises/${dialogItem.value.id}`);
  onSaved("Ejercicio quitado de la rutina");
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <PageHeader :title="routine?.name ?? 'Rutina'" :subtitle="routine?.description ?? ''" :back="{ to: '/routines', label: 'Rutinas' }">
        <template v-if="routine">
          <button type="button" class="ui-btn ui-btn--small only-desktop" @click="openDialog('add')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Agregar ejercicio</button>
          <OptionsMenu label="Opciones de la rutina" :options="options" />
        </template>
      </PageHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <ol v-if="routineExercises.length" class="ui-list">
          <li v-for="exercise in routineExercises" :key="exercise.id" class="ui-row">
            <div class="ui-row__text">
              <h2 class="ui-row__title">{{ exercise.exercise_name }}</h2>
              <p class="ui-sub">{{ exercise.muscle_group || "Sin grupo" }} · {{ formatTarget(exercise) }}</p>
            </div>
            <button type="button" class="ui-icon-btn ui-danger-text" :aria-label="`Quitar ${exercise.exercise_name}`" @click="openDialog('remove', exercise)"><AppIcon name="trash" :size="20" /></button>
          </li>
        </ol>
        <p v-else class="ui-card ui-sub">Esta rutina está vacía. Agrega ejercicios para que tus clientes puedan seguirla.</p>
        <button v-if="routine" type="button" class="ui-btn only-mobile" @click="openDialog('add')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Agregar ejercicio</button>
      </LoadState>
    </div>

    <RoutineExerciseDialog v-if="dialog === 'add'" :routine="routine" :exercises="catalog" @saved="onSaved" @close="closeDialog" />
    <RoutineFormDialog v-if="dialog === 'edit'" :routine="routine" @saved="onSaved('Rutina actualizada')" @close="closeDialog" />
    <AssignRoutineDialog v-if="dialog === 'assign'" :routine="routine" :clients="clients" @saved="onSaved" @close="closeDialog" />
    <DeleteRoutineDialog v-if="dialog === 'delete'" :routine="routine" @deleted="onDeleted" @close="closeDialog" />
    <ConfirmDialog
      v-if="dialog === 'remove'"
      :title="`¿Quitar ${dialogItem.exercise_name}?`"
      message="Saldrá de esta rutina. El progreso de los clientes se conserva."
      confirm-label="Quitar ejercicio"
      :action="removeExercise"
      @close="closeDialog"
    />
  </StaffLayout>
</template>

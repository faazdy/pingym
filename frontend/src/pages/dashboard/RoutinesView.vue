<script setup>
import { onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { pluralize } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import ExerciseFormDialog from "../../components/shared/ExerciseFormDialog.vue";
import LoadState from "../../components/shared/LoadState.vue";
import OptionsMenu from "../../components/shared/OptionsMenu.vue";
import RoutineFormDialog from "../../components/shared/RoutineFormDialog.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import AssignRoutineDialog from "../../components/staff/AssignRoutineDialog.vue";
import DeleteRoutineDialog from "../../components/staff/DeleteRoutineDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const auth = useAuthStore();
const router = useRouter();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const routines = ref([]);
const clients = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  const [routineList, clientList] = await Promise.all([
    api.get(`/routines/gym/${auth.user.gym_id}`),
    api.get(`/clients/${auth.user.gym_id}`),
  ]);
  const clientUserIds = new Set(clientList.data.map((client) => client.user_id));
  routines.value = routineList.data.map((routine) => ({ ...routine, isFromClient: clientUserIds.has(routine.trainer_id) }));
  clients.value = clientList.data;
});
onMounted(load);

const optionsFor = (routine) => [
  { label: "Asignar a un cliente", icon: "people", action: () => openDialog("assign", routine) },
  { label: "Editar", icon: "edit", action: () => openDialog("form", routine) },
  { label: "Eliminar…", icon: "trash", danger: true, action: () => openDialog("delete", routine) },
];

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
// Una rutina nueva está vacía: se abre para agregarle ejercicios
const onRoutineSaved = (routine) => {
  if (dialogItem.value) return onSaved("Rutina actualizada");
  showToast("Rutina creada");
  router.push(`/routines/${routine.id}`);
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Rutinas" :subtitle="loading ? '' : `${pluralize(routines.length, 'rutina', 'rutinas')} en el gimnasio.`">
        <button type="button" class="ui-btn ui-btn--light ui-btn--small" @click="openDialog('exercise')">Nuevo ejercicio</button>
        <button type="button" class="ui-btn ui-btn--small" @click="openDialog('form')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nueva rutina</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <ul v-if="routines.length" class="ui-list">
          <li v-for="routine in routines" :key="routine.id" class="ui-row routine">
            <span class="ui-tile" :class="{ 'ui-tile--brand': !routine.isFromClient }"><AppIcon name="clipboard" /></span>
            <div class="ui-row__text">
              <h2 class="ui-row__title">{{ routine.name }}</h2>
              <p class="ui-sub">{{ routine.description || "Sin descripción" }} · {{ routine.assigned_count ? `Asignada a ${pluralize(routine.assigned_count, "cliente", "clientes")}` : "Sin asignar" }}</p>
              <StatusPill class="routine__author" :label="`Creada por ${routine.trainer_name ?? 'alguien que ya no está'}`" :tone="routine.isFromClient ? 'neutral' : 'info'" :dot="false" />
            </div>
            <RouterLink class="ui-btn ui-btn--light ui-btn--small" :to="`/routines/${routine.id}`" :aria-label="`Ver ${routine.name}`">Ver</RouterLink>
            <OptionsMenu :label="`Más opciones de ${routine.name}`" :options="optionsFor(routine)" />
          </li>
        </ul>
        <p v-else class="ui-card ui-sub">Aún no hay rutinas. Crea la primera y asígnala a tus clientes.</p>
      </LoadState>
    </div>

    <RoutineFormDialog v-if="dialog === 'form'" :routine="dialogItem" @saved="onRoutineSaved" @close="closeDialog" />
    <ExerciseFormDialog v-if="dialog === 'exercise'" @saved="onSaved('Ejercicio creado')" @close="closeDialog" />
    <AssignRoutineDialog v-if="dialog === 'assign'" :routine="dialogItem" :clients="clients" @saved="onSaved" @close="closeDialog" />
    <DeleteRoutineDialog v-if="dialog === 'delete'" :routine="dialogItem" @deleted="onSaved('Rutina eliminada')" @close="closeDialog" />
  </StaffLayout>
</template>

<style scoped>
.routine__author { align-self: flex-start; margin-top: 4px; }
@media (max-width: 699px) { .routine .ui-tile { display: none; } }
</style>

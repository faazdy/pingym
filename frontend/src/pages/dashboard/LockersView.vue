<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatCalendarDate, pluralize } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import FilterChips from "../../components/shared/FilterChips.vue";
import FormDialog from "../../components/shared/FormDialog.vue";
import FormField from "../../components/shared/FormField.vue";
import LoadState from "../../components/shared/LoadState.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import AssignLockerDialog from "../../components/staff/AssignLockerDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const lockers = ref([]);
const clients = ref([]);
const filter = ref("all");
const newNumber = ref("");

const { loading, error, load, retry } = useLoader(async () => {
  const [lockerList, clientList] = await Promise.all([
    api.get(`/lockers/${auth.user.gym_id}`),
    api.get(`/clients/${auth.user.gym_id}`),
  ]);
  lockers.value = lockerList.data.map((locker) => ({ ...locker, isFree: locker.status === "available" }));
  clients.value = clientList.data;
});
onMounted(load);

const free = computed(() => lockers.value.filter((locker) => locker.isFree));
const occupied = computed(() => lockers.value.filter((locker) => !locker.isFree));
const filterOptions = computed(() => [
  { value: "all", label: "Todos", count: lockers.value.length },
  { value: "free", label: "Libres", count: free.value.length },
  { value: "occupied", label: "Ocupados", count: occupied.value.length },
]);
const visibleLockers = computed(() => ({ all: lockers, free, occupied })[filter.value].value);

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const openNewLocker = () => {
  newNumber.value = Math.max(0, ...lockers.value.map((locker) => locker.locker_number)) + 1;
  openDialog("create");
};
const createLocker = async () => {
  await api.post("/lockers", { locker_number: Number(newNumber.value) });
  onSaved(`Casillero #${newNumber.value} creado`);
};
const releaseLocker = async () => {
  const { id, client_id, locker_number: number } = dialogItem.value;
  await api.post("/lockers/release", { client_id, locker_id: id });
  onSaved(`Casillero #${number} libre`);
};
const deleteLocker = async () => {
  await api.delete(`/lockers/${dialogItem.value.id}`);
  onSaved("Casillero eliminado");
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Casilleros" :subtitle="loading ? '' : `${pluralize(free.length, 'libre', 'libres')} de ${lockers.length}.`">
        <button type="button" class="ui-btn ui-btn--small" :disabled="loading" @click="openNewLocker"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo casillero</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <FilterChips v-model="filter" label="Filtrar casilleros" :options="filterOptions" />
        <ul v-if="visibleLockers.length" class="ui-grid lockers">
          <li v-for="locker in visibleLockers" :key="locker.id" class="locker" :class="{ 'locker--occupied': !locker.isFree }">
            <div class="locker__top">
              <span class="locker__number">#{{ locker.locker_number }}</span>
              <StatusPill :label="locker.isFree ? 'Libre' : 'Ocupado'" :tone="locker.isFree ? 'ok' : 'warn'" />
            </div>
            <div class="locker__client">
              <p>{{ locker.client_name ?? "Sin asignar" }}</p>
              <p v-if="locker.assigned_at" class="ui-hint">Desde el {{ formatCalendarDate(locker.assigned_at) }}</p>
            </div>
            <div class="ui-actions">
              <button v-if="locker.isFree" type="button" class="ui-btn ui-btn--small" :aria-label="`Asignar casillero ${locker.locker_number}`" @click="openDialog('assign', locker)">Asignar</button>
              <button v-else type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Liberar casillero ${locker.locker_number}`" @click="openDialog('release', locker)">Liberar</button>
              <button v-if="locker.isFree" type="button" class="ui-icon-btn ui-danger-text" :aria-label="`Eliminar casillero ${locker.locker_number}`" @click="openDialog('delete', locker)"><AppIcon name="trash" :size="20" /></button>
            </div>
          </li>
        </ul>
        <p v-else class="ui-card ui-sub">{{ lockers.length ? "No hay casilleros con ese filtro." : "Aún no hay casilleros. Crea el primero." }}</p>
      </LoadState>
    </div>

    <AssignLockerDialog v-if="dialog === 'assign'" :locker="dialogItem" :clients="clients" @saved="onSaved" @close="closeDialog" />
    <FormDialog v-if="dialog === 'create'" title="Nuevo casillero" :width="440" submit-label="Crear casillero" :save="createLocker" @close="closeDialog">
      <FormField v-model="newNumber" label="Número" type="number" min="1" step="1" required />
    </FormDialog>
    <ConfirmDialog v-if="dialog === 'release'" :title="`¿Liberar el casillero #${dialogItem.locker_number}?`" :message="`${dialogItem.client_name} dejará de tenerlo asignado.`" confirm-label="Liberar" :action="releaseLocker" @close="closeDialog" />
    <ConfirmDialog v-if="dialog === 'delete'" :title="`¿Eliminar el casillero #${dialogItem.locker_number}?`" message="Desaparecerá de la lista de casilleros." confirm-label="Eliminar casillero" :action="deleteLocker" @close="closeDialog" />
  </StaffLayout>
</template>

<style scoped>
.lockers { list-style: none; }
.locker { display: flex; flex-direction: column; gap: 14px; padding: 18px; border: 1px solid transparent; border-radius: 18px; background: var(--color-surface); }
.locker--occupied { border-color: #f2dfa6; }
.locker__top { display: flex; align-items: center; justify-content: space-between; }
.locker__number { font-size: 28px; line-height: 32px; font-weight: 700; letter-spacing: -0.02em; }
.locker__client { min-height: 40px; font-size: 15px; font-weight: 500; overflow-wrap: anywhere; }
.locker:not(.locker--occupied) .locker__client { color: var(--color-text-sub); }
@media (max-width: 699px) {
  .lockers { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .locker { padding: 14px; }
  .locker__number { font-size: 22px; }
}
</style>

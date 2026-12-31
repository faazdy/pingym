<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { matchesSearch, pluralize } from "../../utils/format";
import { getMembershipStatus } from "../../utils/memberships";
import AppIcon from "../../components/shared/AppIcon.vue";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import FilterChips from "../../components/shared/FilterChips.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SearchInput from "../../components/shared/SearchInput.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import ClientFormDialog from "../../components/staff/ClientFormDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const FILTERS = [
  { value: "all", label: "Todos", matches: () => true },
  { value: "active", label: "Activos", matches: (kind) => kind !== "none" },
  { value: "expiring", label: "Por vencer", matches: (kind) => kind === "expiring" },
  { value: "none", label: "Sin membresía", matches: (kind) => kind === "none" },
];

const auth = useAuthStore();
const route = useRoute();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();

const clients = ref([]);
const plans = ref([]);
const filter = ref("all");
const search = ref("");

const { loading, error, load, retry } = useLoader(async () => {
  const [clientList, planList] = await Promise.all([
    api.get(`/clients/${auth.user.gym_id}`),
    api.get(`/memberships/gym/${auth.user.gym_id}`),
  ]);
  clients.value = clientList.data.map((client) => ({ ...client, status: getMembershipStatus(client) }));
  plans.value = planList.data;
});
onMounted(async () => {
  await load();
  if (route.query.new && auth.isAdmin) openDialog("form"); // enlace "Nuevo cliente" de Inicio
});

const filterOptions = computed(() =>
  FILTERS.map((option) => ({ ...option, count: clients.value.filter(({ status }) => option.matches(status.kind)).length })),
);
const visibleClients = computed(() => {
  const { matches } = FILTERS.find((option) => option.value === filter.value);
  return clients.value.filter((client) => matches(client.status.kind) && matchesSearch(search.value, client.name, client.email));
});

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const deleteClient = async () => {
  await api.delete(`/clients/${dialogItem.value.user_id}`);
  onSaved("Cliente eliminado");
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Clientes" :subtitle="loading ? '' : `${pluralize(clients.length, 'cliente', 'clientes')} en ${auth.user.gym_name}.`">
        <button v-if="auth.isAdmin" type="button" class="ui-btn ui-btn--small" @click="openDialog('form')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo cliente</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="ui-toolbar">
          <FilterChips v-model="filter" label="Filtrar por membresía" :options="filterOptions" />
          <SearchInput v-model="search" label="Buscar por nombre o correo" />
        </div>
        <table v-if="visibleClients.length" class="ui-table">
          <thead>
            <tr>
              <th scope="col">Cliente</th><th scope="col">Teléfono</th><th scope="col">Membresía</th><th scope="col">Casillero</th>
              <th v-if="auth.isAdmin" scope="col"><span class="visually-hidden">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="client in visibleClients" :key="client.id">
              <th scope="row"><PersonLabel :name="client.name" :subtitle="client.email" /></th>
              <td data-label="Teléfono">{{ client.phone || "—" }}</td>
              <td data-label="Membresía"><StatusPill :label="client.status.label" :tone="client.status.tone" /></td>
              <td data-label="Casillero">{{ client.locker_number == null ? "—" : `#${client.locker_number}` }}</td>
              <td v-if="auth.isAdmin">
                <div class="ui-table__actions">
                  <button type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Editar a ${client.name}`" @click="openDialog('form', client)">Editar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="ui-card ui-sub">{{ clients.length ? "Ningún cliente coincide con el filtro." : "Aún no hay clientes en el gimnasio." }}</p>
      </LoadState>
    </div>

    <ClientFormDialog v-if="dialog === 'form'" :client="dialogItem" :plans="plans" @saved="onSaved" @delete="openDialog('delete', dialogItem)" @close="closeDialog" />
    <ConfirmDialog
      v-if="dialog === 'delete'"
      :title="`¿Eliminar a ${dialogItem.name}?`"
      message="Se borrará su cuenta y no podrá volver a entrar. Esta acción no se puede deshacer."
      confirm-label="Eliminar cliente"
      :action="deleteClient"
      @close="closeDialog"
    />
  </StaffLayout>
</template>

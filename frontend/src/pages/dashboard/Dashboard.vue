<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { getPeriod, toRangeParams } from "../../utils/attendance";
import { firstName, formatLongDate, formatTime, pluralize } from "../../utils/format";
import { getMembershipStatus } from "../../utils/memberships";
import AppIcon from "../../components/shared/AppIcon.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatCard from "../../components/shared/StatCard.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import AssignMembershipDialog from "../../components/staff/AssignMembershipDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const gymId = auth.user.gym_id;

const clients = ref([]);
const entries = ref([]);
const routines = ref([]);
const lockers = ref([]);
const plans = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  // Casilleros y planes solo los gestiona el administrador
  const adminData = auth.isAdmin
    ? [api.get(`/lockers/${gymId}`), api.get(`/memberships/gym/${gymId}`)]
    : [api.get(`/routines/gym/${gymId}`)];
  const [clientList, attendance, ...rest] = await Promise.all([
    api.get(`/clients/${gymId}`),
    api.get(`/attendance/${gymId}`, { params: toRangeParams(getPeriod(new Date(), "day")) }),
    ...adminData,
  ]);
  clients.value = clientList.data;
  entries.value = attendance.data;
  if (auth.isAdmin) [lockers.value, plans.value] = rest.map(({ data }) => data);
  else routines.value = rest[0].data;
});
onMounted(load);

const withStatus = computed(() => clients.value.map((client) => ({ ...client, status: getMembershipStatus(client) })));
const expiring = computed(() => withStatus.value.filter((client) => client.status.kind === "expiring"));
const needAttention = computed(() => [...withStatus.value.filter((client) => client.status.kind === "none"), ...expiring.value]);
const withMembership = computed(() => withStatus.value.filter((client) => client.status.kind !== "none").length);
const freeLockers = computed(() => lockers.value.filter((locker) => locker.status === "available").length);

const onAssigned = (message) => {
  closeDialog();
  showToast(message);
  load();
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader :title="`Hola, ${firstName(auth.user.name)}`" :subtitle="`${formatLongDate(new Date())} · ${auth.user.gym_name}`">
        <RouterLink v-if="auth.isAdmin" to="/clients?new=1" class="ui-btn ui-btn--light ui-btn--small">Nuevo cliente</RouterLink>
        <button v-if="auth.isAdmin" type="button" class="ui-btn ui-btn--light ui-btn--small" :disabled="loading" @click="openDialog('assign')">Asignar membresía</button>
        <RouterLink to="/attendance" class="ui-btn ui-btn--small"><AppIcon name="check" :size="18" :stroke-width="2.2" class="check" />Registrar entrada</RouterLink>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="stats">
          <StatCard to="/clients" label="Clientes" :value="clients.length" :hint="`${withMembership} con membresía activa`" />
          <StatCard to="/attendance" label="Entradas hoy" :value="entries.length" hint="Registradas en recepción" />
          <StatCard v-if="auth.isAdmin" to="/lockers" label="Casilleros libres" :value="freeLockers" :hint="`De ${lockers.length} en total`" />
          <StatCard v-else to="/routines" label="Rutinas" :value="routines.length" hint="En el gimnasio" />
          <StatCard :to="auth.isAdmin ? '/memberships' : '/clients'" label="Por vencer" :value="expiring.length" hint="En los próximos 7 días" />
        </div>

        <div class="columns">
          <section class="ui-block">
            <h2 class="ui-heading">Requieren atención</h2>
            <ul v-if="needAttention.length" class="ui-list">
              <li v-for="client in needAttention" :key="client.id" class="ui-row">
                <PersonLabel :name="client.name" class="grow" />
                <StatusPill :label="client.status.label" :tone="client.status.tone" />
                <button v-if="auth.isAdmin" type="button" class="ui-btn ui-btn--light ui-btn--small" @click="openDialog('assign', client)">
                  {{ client.status.kind === "none" ? "Asignar" : "Renovar" }}<span class="visually-hidden"> membresía de {{ client.name }}</span>
                </button>
              </li>
            </ul>
            <p v-else class="ui-card ui-sub">Todos tus clientes tienen la membresía al día.</p>
          </section>

          <section class="ui-block">
            <div class="ui-toolbar">
              <h2 class="ui-heading">Entradas de hoy</h2>
              <RouterLink to="/attendance" class="more">Ver asistencia</RouterLink>
            </div>
            <ul v-if="entries.length" class="ui-list">
              <li v-for="entry in entries" :key="entry.id" class="ui-row">
                <PersonLabel :name="entry.client_name" class="grow" />
                <span class="ui-sub">{{ formatTime(entry.check_in) }}</span>
              </li>
            </ul>
            <p v-else class="ui-card ui-sub">{{ pluralize(0, "entrada", "entradas") }} por ahora.</p>
          </section>
        </div>
      </LoadState>
    </div>

    <AssignMembershipDialog v-if="dialog === 'assign'" :clients="clients" :plans="plans" :initial-client-id="dialogItem?.id" @saved="onAssigned" @close="closeDialog" />
  </StaffLayout>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; }
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 24px 20px; align-items: start; }
.columns .ui-row { flex-wrap: wrap; }
.grow { flex: 1 1 140px; }
.check { color: var(--color-secondary); }
.more { color: var(--color-text); font-size: 15px; font-weight: 500; }
</style>

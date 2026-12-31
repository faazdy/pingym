<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatCalendarDate, pluralize } from "../../utils/format";
import { getMembershipStatus } from "../../utils/memberships";
import AppIcon from "../../components/shared/AppIcon.vue";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import AssignMembershipDialog from "../../components/staff/AssignMembershipDialog.vue";
import PlanFormDialog from "../../components/staff/PlanFormDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const plans = ref([]);
const clients = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  const [planList, clientList] = await Promise.all([
    api.get(`/memberships/gym/${auth.user.gym_id}`),
    api.get(`/clients/${auth.user.gym_id}`),
  ]);
  plans.value = planList.data;
  clients.value = clientList.data;
});
onMounted(load);

const remainingPercent = (client) => Math.min(100, (client.days_remaining / client.membership_duration_days) * 100);

// Primero las que vencen antes; al final, quienes no tienen membresía
const sortedClients = computed(() =>
  clients.value
    .map((client) => ({ ...client, status: getMembershipStatus(client) }))
    .sort((one, other) => (one.days_remaining ?? Infinity) - (other.days_remaining ?? Infinity) || one.name.localeCompare(other.name)),
);

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const deletePlan = async () => {
  await api.delete(`/memberships/${dialogItem.value.id}`);
  onSaved("Plan eliminado");
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Membresías" subtitle="Los planes que vendes y quién tiene cada uno.">
        <button type="button" class="ui-btn ui-btn--light ui-btn--small" @click="openDialog('plan')">Nuevo plan</button>
        <button type="button" class="ui-btn ui-btn--small" :disabled="loading" @click="openDialog('assign')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Asignar membresía</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <section class="ui-block">
          <h2 class="ui-heading">Planes</h2>
          <ul v-if="plans.length" class="ui-grid plans">
            <li v-for="plan in plans" :key="plan.id" class="ui-card plan">
              <div>
                <h3 class="ui-heading">{{ plan.name }}</h3>
                <p class="ui-sub">{{ pluralize(plan.duration_days, "día", "días") }}</p>
              </div>
              <div class="ui-actions">
                <button type="button" class="ui-btn ui-btn--light ui-btn--small plan__edit" :aria-label="`Editar plan ${plan.name}`" @click="openDialog('plan', plan)">Editar</button>
                <button type="button" class="ui-icon-btn ui-danger-text" :aria-label="`Eliminar plan ${plan.name}`" @click="openDialog('delete', plan)"><AppIcon name="trash" :size="20" /></button>
              </div>
            </li>
          </ul>
          <p v-else class="ui-card ui-sub">Aún no hay planes. Crea uno para poder asignarlo a tus clientes.</p>
        </section>

        <section class="ui-block">
          <h2 class="ui-heading">Clientes</h2>
          <table v-if="clients.length" class="ui-table">
            <thead>
              <tr>
                <th scope="col">Cliente</th><th scope="col">Plan</th><th scope="col">Quedan</th><th scope="col">Vence</th>
                <th scope="col"><span class="visually-hidden">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="client in sortedClients" :key="client.id">
                <th scope="row"><PersonLabel :name="client.name" /></th>
                <template v-if="client.status.kind === 'none'">
                  <td data-label="Plan">—</td>
                  <td data-label="Quedan"><span class="ui-sub">Sin membresía</span></td>
                  <td data-label="Vence">—</td>
                </template>
                <template v-else>
                  <td data-label="Plan">{{ client.membership_name }}</td>
                  <td data-label="Quedan">
                    <div class="remaining" :class="{ 'remaining--low': client.status.kind === 'expiring' }">
                      {{ pluralize(client.days_remaining, "día", "días") }}
                      <span class="remaining__track"><span class="remaining__bar" :style="{ width: `${remainingPercent(client)}%` }" /></span>
                    </div>
                  </td>
                  <td data-label="Vence">{{ formatCalendarDate(client.membership_end_date) }}</td>
                </template>
                <td>
                  <div class="ui-table__actions">
                    <button v-if="client.status.kind !== 'active'" type="button" class="ui-btn ui-btn--light ui-btn--small" @click="openDialog('assign', client)">
                      {{ client.status.kind === "none" ? "Asignar" : "Renovar" }}<span class="visually-hidden"> membresía de {{ client.name }}</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-else class="ui-card ui-sub">Aún no hay clientes en el gimnasio.</p>
        </section>
      </LoadState>
    </div>

    <PlanFormDialog v-if="dialog === 'plan'" :plan="dialogItem" @saved="onSaved" @close="closeDialog" />
    <AssignMembershipDialog v-if="dialog === 'assign'" :clients="clients" :plans="plans" :initial-client-id="dialogItem?.id" @saved="onSaved" @close="closeDialog" />
    <ConfirmDialog
      v-if="dialog === 'delete'"
      :title="`¿Eliminar el plan ${dialogItem.name}?`"
      message="Dejará de estar disponible para asignarlo."
      confirm-label="Eliminar plan"
      :action="deletePlan"
      @close="closeDialog"
    />
  </StaffLayout>
</template>

<style scoped>
.plans { list-style: none; }
.plan { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; }
.plan .plan__edit { flex: none; }
.remaining { display: inline-flex; flex-direction: column; gap: 6px; font-weight: 500; }
.remaining__track { width: 120px; height: 6px; border-radius: 3px; background: var(--color-fill); overflow: hidden; }
.remaining__bar { display: block; height: 100%; border-radius: 3px; background: var(--color-ok-text); }
.remaining--low .remaining__bar { background: #9a6700; }
</style>

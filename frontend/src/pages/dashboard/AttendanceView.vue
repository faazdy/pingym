<script setup>
import { computed, onMounted, ref, watch } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { getApiMessage } from "../../utils/apiError";
import { getPeriod, toRangeParams } from "../../utils/attendance";
import { formatShortDate, formatTime, formatWeekdayDate, isToday, pluralize, toDateInput } from "../../utils/format";
import { getMembershipStatus } from "../../utils/memberships";
import AppIcon from "../../components/shared/AppIcon.vue";
import FilterChips from "../../components/shared/FilterChips.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const UNITS = [{ value: "day", label: "Día" }, { value: "week", label: "Semana" }];

const auth = useAuthStore();
const clients = ref([]);
const entries = ref([]);

const unit = ref("day");
const date = ref(new Date());
const period = computed(() => getPeriod(date.value, unit.value));
const isCurrentPeriod = computed(() => new Date() < period.value.end);
const periodLabel = computed(() => {
  const { start, end } = period.value;
  if (unit.value === "week") return `${formatShortDate(start)} – ${formatShortDate(new Date(end - 1))}`;
  return isToday(start) ? `Hoy · ${formatWeekdayDate(start).toLowerCase()}` : formatWeekdayDate(start);
});
const move = (direction) => {
  const { start, end } = period.value;
  date.value = direction < 0 ? getPeriod(new Date(start - 1), unit.value).start : end;
};
const today = toDateInput(new Date());
const pickDate = (event) => event.target.value && (date.value = new Date(`${event.target.value}T00:00`));

const fetchEntries = async () => {
  const requested = period.value;
  const { data } = await api.get(`/attendance/${auth.user.gym_id}`, { params: toRangeParams(requested) });
  if (requested === period.value) entries.value = data; // llegó tarde: ya se eligió otro día
};
const { loading, error, load, retry } = useLoader(async () => {
  const [clientList] = await Promise.all([api.get(`/clients/${auth.user.gym_id}`), fetchEntries()]);
  clients.value = clientList.data;
});
onMounted(load);
watch(period, load);

const statusOf = (clientId) => getMembershipStatus(clients.value.find((client) => client.id === clientId));

const clientId = ref("");
const saving = ref(false);
const feedback = ref({ text: "Busca al cliente cuando llegue y regístralo con un clic.", warn: false });

const register = async () => {
  const client = clients.value.find((item) => item.id === clientId.value);
  saving.value = true;
  try {
    await api.post("/attendance/check-in", { client_id: client.id });
    const withoutMembership = getMembershipStatus(client).kind === "none";
    feedback.value = {
      text: `Entrada de ${client.name} registrada.${withoutMembership ? " Ojo: está sin membresía." : ""}`,
      warn: withoutMembership,
    };
    clientId.value = "";
    date.value = new Date();
  } catch (err) {
    feedback.value = { text: getApiMessage(err, "No se registró la entrada. Inténtalo de nuevo."), warn: true };
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Asistencia" subtitle="Registra quién entra y revisa el historial." />

      <LoadState :loading="loading" :error="error" @retry="retry">
        <form class="check-in" @submit.prevent="register">
          <h2 class="ui-heading">Registrar entrada</h2>
          <div class="check-in__row">
            <label for="check-in-client" class="visually-hidden">Cliente</label>
            <select id="check-in-client" v-model="clientId" required>
              <option value="" disabled>Elige un cliente…</option>
              <option v-for="client in clients" :key="client.id" :value="client.id">{{ client.name }}</option>
            </select>
            <button type="submit" :disabled="saving"><AppIcon name="check" :size="18" :stroke-width="2.4" />Registrar</button>
          </div>
          <p role="status" class="check-in__feedback" :class="{ 'check-in__feedback--warn': feedback.warn }">{{ feedback.text }}</p>
        </form>

        <div class="ui-toolbar">
          <div class="period">
            <button type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="unit === 'day' ? 'Día anterior' : 'Semana anterior'" @click="move(-1)"><AppIcon name="chevronLeft" :size="18" :stroke-width="2.2" /></button>
            <p class="period__label" aria-live="polite">{{ periodLabel }}</p>
            <button type="button" class="ui-btn ui-btn--light ui-btn--small" :disabled="isCurrentPeriod" :aria-label="unit === 'day' ? 'Día siguiente' : 'Semana siguiente'" @click="move(1)"><AppIcon name="chevronRight" :size="18" :stroke-width="2.2" /></button>
          </div>
          <div class="period">
            <input type="date" class="ui-input period__date" aria-label="Ir a una fecha" :value="toDateInput(date)" :max="today" @change="pickDate" />
            <FilterChips v-model="unit" label="Ver por" :options="UNITS" />
          </div>
        </div>

        <section class="ui-block">
          <p class="ui-sub">{{ pluralize(entries.length, "entrada", "entradas") }}</p>
          <table v-if="entries.length" class="ui-table">
            <thead><tr><th scope="col">Cliente</th><th scope="col">Hora</th><th scope="col">Membresía hoy</th></tr></thead>
            <tbody>
              <tr v-for="entry in entries" :key="entry.id">
                <th scope="row"><PersonLabel :name="entry.client_name" /></th>
                <td data-label="Hora">{{ unit === "week" ? `${formatShortDate(entry.check_in)}, ` : "" }}{{ formatTime(entry.check_in) }}</td>
                <td data-label="Membresía hoy"><StatusPill :label="statusOf(entry.client_id).label" :tone="statusOf(entry.client_id).tone" /></td>
              </tr>
            </tbody>
          </table>
          <p v-else class="ui-card ui-sub">No hay entradas registradas.</p>
        </section>
      </LoadState>
    </div>
  </StaffLayout>
</template>

<style scoped>
.check-in { display: flex; flex-direction: column; gap: 14px; padding: 20px; border-radius: 18px; background: var(--color-text); color: #fff; }
.check-in__row { display: flex; flex-wrap: wrap; gap: 10px; }
.check-in select { flex: 1 1 260px; min-width: 0; height: 48px; padding: 0 14px; border: 0; border-radius: 12px; background: #fff; color: var(--color-text); font: 400 16px var(--font-sans); }
.check-in button { display: flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 22px; border: 0; border-radius: 12px; background: var(--color-secondary); color: #111; font: 600 16px var(--font-sans); cursor: pointer; }
.check-in button:disabled { opacity: 0.6; }
.check-in :focus-visible { outline-color: var(--color-secondary); }
.check-in__feedback { font-size: 15px; color: var(--color-dark-sub); }
.check-in__feedback--warn { color: #ffd27a; }
.period { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.period__label { min-width: 190px; text-align: center; font-weight: 600; }
.period__date { width: auto; min-height: 44px; border-radius: 12px; background: var(--color-surface); font-size: 15px; }
@media (max-width: 699px) {
  .period:first-child { width: 100%; justify-content: space-between; }
  .period__label { flex: 1; min-width: 0; }
}
</style>

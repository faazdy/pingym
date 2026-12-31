<script setup>
import { computed, ref, watch } from "vue";
import api from "../../services/api";
import { addCalendarDays, formatCalendarDate, toDateInput } from "../../utils/format";
import { getMembershipStatus } from "../../utils/memberships";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";

const props = defineProps({
  clients: { type: Array, required: true },
  plans: { type: Array, required: true },
  initialClientId: { type: String, default: "" },
});
const emit = defineEmits(["saved", "close"]);

const today = toDateInput(new Date());
const clientId = ref(props.initialClientId);
const planId = ref("");
const startDate = ref(today);

const client = computed(() => props.clients.find((item) => item.id === clientId.value));
const plan = computed(() => props.plans.find((item) => item.id === planId.value));
// Al renovar se empieza cuando termina la actual, para no perder los días que quedan
const latestStart = computed(() => client.value?.membership_end_date?.slice(0, 10) ?? today);
watch(
  client,
  () => {
    startDate.value = latestStart.value;
    planId.value = props.plans.find((item) => item.name === client.value?.membership_name)?.id ?? "";
  },
  { immediate: true },
);

const endDate = computed(() =>
  plan.value && startDate.value ? formatCalendarDate(addCalendarDays(startDate.value, plan.value.duration_days)) : "—",
);

const save = async () => {
  await api.post("/memberships/assign", { client_id: clientId.value, membership_id: planId.value, start_date: startDate.value });
  emit("saved", `${plan.value.name} asignada a ${client.value.name}`);
};
</script>

<template>
  <FormDialog title="Asignar membresía" subtitle="Elige el cliente, el plan y desde cuándo cuenta." submit-label="Asignar membresía" :disabled="!plans.length" :save="save" @close="emit('close')">
    <FormField v-model="clientId" label="Cliente" required>
      <option value="" disabled>Elige un cliente…</option>
      <option v-for="item in clients" :key="item.id" :value="item.id">{{ item.name }} · {{ getMembershipStatus(item).label }}</option>
    </FormField>
    <fieldset class="ui-field">
      <legend class="plans__title">Plan</legend>
      <div v-if="plans.length" class="plans">
        <label v-for="item in plans" :key="item.id" class="plan">
          <input v-model="planId" type="radio" name="plan" :value="item.id" class="visually-hidden" required />
          <span class="plan__name">{{ item.name }}</span>
          <span class="ui-hint">{{ item.duration_days }} días</span>
        </label>
      </div>
      <p v-else class="ui-sub">Aún no hay planes. Crea uno en Membresías.</p>
    </fieldset>
    <FormField v-model="startDate" label="Empieza el" type="date" :max="latestStart > today ? latestStart : today" required />
    <p class="summary">Vence el <strong>{{ endDate }}</strong></p>
  </FormDialog>
</template>

<style scoped>
.plans__title { margin-bottom: 6px; font-size: 15px; font-weight: 500; }
.plans { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
.plan { position: relative; display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border: 2px solid var(--color-field-border); border-radius: 12px; cursor: pointer; overflow-wrap: anywhere; }
.plan:has(:checked) { border-color: var(--color-text); background: var(--color-surface-alt); }
.plan:has(:focus-visible) { outline: 3px solid var(--color-secondary); outline-offset: 2px; }
.plan__name { font-weight: 600; }
.summary { padding: 14px 16px; border-radius: 12px; background: var(--color-bg); font-size: 15px; }
</style>

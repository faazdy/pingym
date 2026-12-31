<script setup>
import { computed, ref } from "vue";
import api from "../../services/api";
import { toDateInput } from "../../utils/format";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";

const props = defineProps({
  locker: { type: Object, required: true },
  clients: { type: Array, required: true },
});
const emit = defineEmits(["saved", "close"]);

const today = toDateInput(new Date());
const clientId = ref("");
const startDate = ref(today);
const withoutLocker = computed(() => props.clients.filter((client) => client.locker_number == null));

const save = async () => {
  await api.post("/lockers/assign", { client_id: clientId.value, locker_id: props.locker.id, start_date: startDate.value });
  emit("saved", `Casillero #${props.locker.locker_number} asignado`);
};
</script>

<template>
  <FormDialog :title="`Asignar casillero #${locker.locker_number}`" subtitle="Solo aparecen clientes sin casillero." :width="440" submit-label="Asignar" :disabled="!withoutLocker.length" :save="save" @close="emit('close')">
    <FormField v-model="clientId" label="Cliente" required>
      <option value="" disabled>{{ withoutLocker.length ? "Elige un cliente…" : "Todos tienen casillero" }}</option>
      <option v-for="client in withoutLocker" :key="client.id" :value="client.id">{{ client.name }}</option>
    </FormField>
    <FormField v-model="startDate" label="Desde" type="date" :max="today" required />
  </FormDialog>
</template>

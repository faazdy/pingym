<script setup>
import { ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";

const props = defineProps({
  routine: { type: Object, required: true },
  clients: { type: Array, required: true },
});
const emit = defineEmits(["saved", "close"]);

const clientId = ref("");

const save = async () => {
  await api.post("/routines/assign", { client_id: clientId.value, routine_id: props.routine.id });
  emit("saved", `${props.routine.name} asignada`);
};
</script>

<template>
  <FormDialog title="Asignar rutina" :subtitle="routine.name" :width="440" submit-label="Asignar" :save="save" @close="emit('close')">
    <FormField v-model="clientId" label="Cliente" required>
      <option value="" disabled>Elige un cliente…</option>
      <option v-for="client in clients" :key="client.id" :value="client.id">{{ client.name }}</option>
    </FormField>
  </FormDialog>
</template>

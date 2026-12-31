<script setup>
import { computed, ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";
import NumberStepper from "../shared/NumberStepper.vue";
import ExerciseSelect from "./ExerciseSelect.vue";

const props = defineProps({
  clients: { type: Array, required: true },
  exercises: { type: Array, required: true },
  initialClientId: { type: String, default: "" },
});
const emit = defineEmits(["saved", "close"]);

const form = ref({ clientId: props.initialClientId, exerciseId: "", weight: "", reps: "" });
const isEmpty = computed(() => !Number(form.value.weight) && !Number(form.value.reps));

const save = async () => {
  await api.post("/progress", {
    client_id: form.value.clientId,
    exercise_id: form.value.exerciseId,
    weight: Number(form.value.weight) || 0,
    reps: Number(form.value.reps) || 0,
  });
  emit("saved", form.value.clientId);
};
</script>

<template>
  <FormDialog title="Registrar progreso" subtitle="Indica el peso, las repeticiones o ambos." :width="440" submit-label="Guardar" :disabled="isEmpty" :save="save" @close="emit('close')">
    <FormField v-model="form.clientId" label="Cliente" required>
      <option value="" disabled>Elige un cliente…</option>
      <option v-for="client in clients" :key="client.id" :value="client.id">{{ client.name }}</option>
    </FormField>
    <ExerciseSelect v-model="form.exerciseId" :exercises="exercises" />
    <div class="form-pair">
      <NumberStepper v-model="form.weight" label="Peso (kg)" :step="2.5" />
      <NumberStepper v-model="form.reps" label="Reps" :step="1" integer />
    </div>
  </FormDialog>
</template>

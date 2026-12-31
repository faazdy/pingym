<script setup>
import { ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import NumberStepper from "../shared/NumberStepper.vue";
import ExerciseSelect from "./ExerciseSelect.vue";

const props = defineProps({
  routine: { type: Object, required: true },
  exercises: { type: Array, required: true },
});
const emit = defineEmits(["saved", "close"]);

const form = ref({ exerciseId: "", sets: 3, reps: 10, weight: "" });

const save = async () => {
  await api.post(`/routines/${props.routine.id}/exercises`, {
    exercise_id: form.value.exerciseId,
    sets: form.value.sets || null,
    reps: form.value.reps || null,
    suggested_weight: form.value.weight || null,
  });
  emit("saved", "Ejercicio agregado");
};
</script>

<template>
  <FormDialog title="Agregar ejercicio" :subtitle="routine.name" :width="440" submit-label="Agregar" :save="save" @close="emit('close')">
    <ExerciseSelect v-model="form.exerciseId" :exercises="exercises" />
    <div class="form-pair">
      <NumberStepper v-model="form.sets" label="Series" :step="1" integer />
      <NumberStepper v-model="form.reps" label="Reps" :step="1" integer />
    </div>
    <NumberStepper v-model="form.weight" label="Peso objetivo en kg (opcional)" :step="2.5" />
  </FormDialog>
</template>

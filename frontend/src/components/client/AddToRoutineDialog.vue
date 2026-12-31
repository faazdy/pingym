<script setup>
import { ref } from "vue";
import api from "../../services/api";
import { getApiMessage } from "../../utils/apiError";
import AppDialog from "./AppDialog.vue";
import NumberStepper from "./NumberStepper.vue";

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;
const WEIGHT_STEP = 2.5;

const props = defineProps({
  exercise: { type: Object, required: true },
  // Rutinas propias donde se puede agregar
  routines: { type: Array, required: true },
  initialRoutineId: { type: String, default: null },
});
const emit = defineEmits(["added", "close"]);

const form = ref({
  routineId: props.initialRoutineId ?? props.routines[0]?.id,
  sets: DEFAULT_SETS,
  reps: DEFAULT_REPS,
  weight: "",
});
const error = ref("");
const saving = ref(false);

async function add() {
  saving.value = true;
  error.value = "";
  try {
    await api.post(`/routines/${form.value.routineId}/exercises`, {
      exercise_id: props.exercise.id,
      sets: form.value.sets || null,
      reps: form.value.reps || null,
      suggested_weight: form.value.weight || null,
    });
    emit("added", props.routines.find((routine) => routine.id === form.value.routineId));
  } catch (err) {
    error.value = getApiMessage(err, "No se agregó el ejercicio. Inténtalo de nuevo.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog :title="`Agregar ${exercise.name}`" @close="emit('close')">
    <form class="client-form" @submit.prevent="add">
      <div class="client-field">
        <label for="target-routine">Rutina</label>
        <select id="target-routine" v-model="form.routineId" class="client-input" required>
          <option v-for="routine in routines" :key="routine.id" :value="routine.id">{{ routine.name }}</option>
        </select>
      </div>
      <div class="targets">
        <NumberStepper v-model="form.sets" label="Series" :step="1" integer />
        <NumberStepper v-model="form.reps" label="Reps" :step="1" integer />
      </div>
      <NumberStepper v-model="form.weight" label="Peso objetivo en kg (opcional)" :step="WEIGHT_STEP" />
      <p v-if="error" class="client-error" role="alert">{{ error }}</p>
      <div class="client-actions">
        <button type="submit" class="client-btn" :disabled="saving">Agregar</button>
        <button type="button" class="client-btn client-btn--text" @click="emit('close')">Cancelar</button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.targets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
</style>

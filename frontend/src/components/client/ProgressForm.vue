<script setup>
import { ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useToast } from "../../composables/useToast";
import { getApiMessage } from "../../utils/apiError";
import { formatResult } from "../../utils/format";
import NumberStepper from "./NumberStepper.vue";

const WEIGHT_STEP = 2.5;

const props = defineProps({
  exerciseId: { type: String, required: true },
  // Con id se corrige ese registro; sin id se crea uno nuevo
  recordId: { type: String, default: null },
  weight: { type: [Number, String], default: null },
  reps: { type: [Number, String], default: null },
});
const emit = defineEmits(["saved", "cancel"]);

const auth = useAuthStore();
const { showToast } = useToast();
const toInput = (value) => Number(value) || "";
const form = ref({ weight: toInput(props.weight), reps: toInput(props.reps) });
const error = ref("");
const saving = ref(false);

async function save() {
  // Un campo vacío se guarda como 0 (sin dato): al corregir, la API ignora los nulos
  const values = { weight: Number(form.value.weight) || 0, reps: Number(form.value.reps) || 0 };
  if (values.weight === 0 && values.reps === 0) {
    error.value = "Indica el peso o las repeticiones.";
    return;
  }

  saving.value = true;
  error.value = "";
  try {
    if (props.recordId) {
      await api.put(`/progress/${props.recordId}`, values);
    } else {
      await api.post("/progress", { client_id: auth.user.client_profile_id, exercise_id: props.exerciseId, ...values });
    }
    showToast(`Guardado: ${formatResult(values)}`);
    emit("saved");
  } catch (err) {
    error.value = getApiMessage(err, "No se guardó. Revisa tu conexión e inténtalo de nuevo.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form class="client-form" @submit.prevent="save">
    <div class="values">
      <NumberStepper v-model="form.weight" label="Peso (kg)" :step="WEIGHT_STEP" />
      <NumberStepper v-model="form.reps" label="Reps" :step="1" integer />
    </div>
    <p v-if="error" class="client-error" role="alert">{{ error }}</p>
    <div class="client-actions">
      <button type="submit" class="client-btn" :disabled="saving">{{ saving ? "Guardando…" : "Guardar" }}</button>
      <button type="button" class="client-btn client-btn--text" @click="emit('cancel')">Cancelar</button>
    </div>
  </form>
</template>

<style scoped>
.values { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
</style>

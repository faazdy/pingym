<script setup>
import { ref } from "vue";
import AppDialog from "./AppDialog.vue";
import { getApiMessage } from "../../utils/apiError";

const props = defineProps({
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmLabel: { type: String, required: true },
  // Acción que se ejecuta al confirmar; si falla, el diálogo muestra el motivo
  action: { type: Function, required: true },
});
const emit = defineEmits(["close"]);

const saving = ref(false);
const error = ref("");

const confirm = async () => {
  saving.value = true;
  error.value = "";
  try {
    await props.action();
    emit("close");
  } catch (err) {
    error.value = getApiMessage(err, "No se pudo completar. Inténtalo de nuevo.");
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <AppDialog :title="title" @close="emit('close')">
    <p class="ui-sub">{{ message }}</p>
    <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
    <div class="ui-actions">
      <button type="button" class="ui-btn ui-btn--danger" :disabled="saving" @click="confirm">{{ confirmLabel }}</button>
      <button type="button" class="ui-btn ui-btn--text" @click="emit('close')">Cancelar</button>
    </div>
  </AppDialog>
</template>

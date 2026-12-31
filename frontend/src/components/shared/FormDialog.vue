<script setup>
import { ref } from "vue";
import { getApiMessage } from "../../utils/apiError";
import AppDialog from "./AppDialog.vue";

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  width: { type: Number, default: 520 },
  submitLabel: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  danger: { type: Boolean, default: false },
  // Guarda y avisa a la pantalla. Si falla, el diálogo sigue abierto y muestra el motivo
  save: { type: Function, required: true },
});
const emit = defineEmits(["close"]);

const saving = ref(false);
const error = ref("");

const submit = async () => {
  saving.value = true;
  error.value = "";
  try {
    await props.save();
  } catch (err) {
    error.value = getApiMessage(err, "No se guardó. Inténtalo de nuevo.");
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <AppDialog :title="title" :subtitle="subtitle" :width="width" @close="emit('close')">
    <form class="form" @submit.prevent="submit">
      <slot />
      <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
      <footer class="form__footer">
        <!-- Acción secundaria a la izquierda, por ejemplo "Eliminar…" -->
        <slot name="extra" />
        <button type="button" class="ui-btn ui-btn--light ui-btn--small form__cancel" @click="emit('close')">Cancelar</button>
        <button type="submit" class="ui-btn ui-btn--small" :class="{ 'ui-btn--danger': danger }" :disabled="saving || disabled">{{ submitLabel }}</button>
      </footer>
    </form>
  </AppDialog>
</template>

<style scoped>
.form { display: flex; flex-direction: column; gap: 16px; }
.form__footer { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 16px; border-top: 1px solid var(--color-divider); }
.form__cancel { margin-left: auto; }
.form :deep(.ui-input) { min-height: 44px; border-radius: 10px; background: var(--color-surface); font-size: 16px; }
.form :deep(.form-group) { display: flex; flex-direction: column; gap: 12px; border: 0; min-width: 0; }
.form :deep(.form-group__title) { margin-bottom: 12px; font-size: 13px; font-weight: 600; color: var(--color-text-sub); }
.form :deep(.form-pair) { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 12px; }
</style>

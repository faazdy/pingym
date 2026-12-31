<script setup>
import { onMounted, ref, useId } from "vue";
import AppIcon from "./AppIcon.vue";

// Se monta con v-if: al aparecer se abre y al cerrarse emite "close".
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  width: { type: Number, default: 440 }, // en escritorio; en móvil ocupa todo el ancho
});
const emit = defineEmits(["close"]);

const dialog = ref(null);
const titleId = useId();

onMounted(() => dialog.value.showModal());

const closeOnBackdrop = (event) => {
  if (event.target === dialog.value) emit("close");
};
</script>

<template>
  <dialog ref="dialog" class="dialog" :style="{ '--dialog-width': `${width}px` }" :aria-labelledby="titleId" @cancel.prevent="emit('close')" @mousedown="closeOnBackdrop">
    <div class="dialog__content">
      <header class="dialog__header">
        <div class="dialog__titles">
          <h2 :id="titleId" class="ui-heading">{{ title }}</h2>
          <p v-if="subtitle" class="ui-hint">{{ subtitle }}</p>
        </div>
        <button type="button" class="ui-icon-btn" aria-label="Cerrar" @click="emit('close')">
          <AppIcon name="close" :stroke-width="2" />
        </button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.dialog {
  width: 100%;
  max-width: 100%;
  max-height: 92dvh;
  margin: auto 0 0;
  border: 0;
  border-radius: 24px 24px 0 0;
  background: var(--color-surface);
  color: var(--color-text);
}
.dialog::backdrop { background: rgba(0, 0, 0, 0.4); }
.dialog__content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 20px calc(24px + env(safe-area-inset-bottom));
}
.dialog__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.dialog__titles { min-width: 0; overflow-wrap: anywhere; }
.dialog__header .ui-icon-btn { margin-right: -10px; }

@media (min-width: 600px) {
  .dialog { width: var(--dialog-width); margin: auto; border-radius: 20px; }
}
</style>

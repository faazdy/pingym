<script setup>
import { onMounted, ref, useId } from "vue";
import AppIcon from "./AppIcon.vue";

// Se monta con v-if: al aparecer se abre y al cerrarse emite "close".
defineProps({ title: { type: String, required: true } });
const emit = defineEmits(["close"]);

const dialog = ref(null);
const titleId = useId();

onMounted(() => dialog.value.showModal());

const closeOnBackdrop = (event) => {
  if (event.target === dialog.value) emit("close");
};
</script>

<template>
  <dialog ref="dialog" class="dialog" :aria-labelledby="titleId" @cancel.prevent="emit('close')" @mousedown="closeOnBackdrop">
    <div class="dialog__content">
      <header class="dialog__header">
        <h2 :id="titleId" class="client-heading">{{ title }}</h2>
        <button type="button" class="client-icon-btn" aria-label="Cerrar" @click="emit('close')">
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
.dialog__header h2 { overflow-wrap: anywhere; min-width: 0; }
.dialog__header .client-icon-btn { margin-right: -10px; }

@media (min-width: 600px) {
  .dialog { width: 440px; margin: auto; border-radius: 20px; }
}
</style>

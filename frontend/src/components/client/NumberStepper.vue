<script setup>
import { useId } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  label: { type: String, required: true },
  step: { type: Number, required: true },
  // Solo números enteros (repeticiones) o también decimales (peso)
  integer: { type: Boolean, default: false },
});
// Número, o "" con el campo vacío
const value = defineModel({ type: [Number, String], required: true });
const inputId = useId();

const change = (direction) => {
  value.value = Math.max(0, Math.round(((Number(value.value) || 0) + direction * props.step) * 100) / 100);
};
</script>

<template>
  <div class="client-field">
    <label :for="inputId">{{ label }}</label>
    <div class="stepper">
      <button type="button" class="client-icon-btn" :aria-label="`Bajar ${label}`" @click="change(-1)"><AppIcon name="minus" :size="18" :stroke-width="2.2" /></button>
      <input :id="inputId" v-model.number="value" type="number" min="0" :step="integer ? 1 : 'any'" :inputmode="integer ? 'numeric' : 'decimal'" placeholder="0" />
      <button type="button" class="client-icon-btn" :aria-label="`Subir ${label}`" @click="change(1)"><AppIcon name="plus" :size="18" :stroke-width="2.2" /></button>
    </div>
  </div>
</template>

<style scoped>
.stepper { display: flex; align-items: center; min-height: 52px; border: 1px solid var(--color-icon-muted); border-radius: var(--radius-control); background: var(--color-surface); }
.stepper:focus-within { border-color: var(--color-text); box-shadow: 0 0 0 3px rgba(255, 183, 3, 0.45); }
.stepper input { flex: 1; width: 100%; min-width: 0; min-height: 50px; border: 0; background: none; color: var(--color-text); font: 600 20px var(--font-sans); text-align: center; appearance: textfield; }
.stepper input:focus { outline: none; }
.stepper input::-webkit-inner-spin-button { display: none; }
</style>

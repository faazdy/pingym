<script setup>
import { RouterLink } from "vue-router";
import AppIcon from "./AppIcon.vue";

defineProps({
  to: { type: String, default: "" }, // sin destino no es un enlace
  icon: { type: String, default: "" },
  label: { type: String, required: true },
  value: { type: Number, required: true },
  hint: { type: String, default: "" },
});
</script>

<template>
  <component :is="to ? RouterLink : 'div'" :to="to || undefined" class="stat">
    <span class="stat__label"><AppIcon v-if="icon" :name="icon" :size="18" />{{ label }}</span>
    <span class="stat__value">{{ value }}</span>
    <span v-if="hint" class="ui-hint">{{ hint }}</span>
  </component>
</template>

<style scoped>
.stat { display: flex; flex-direction: column; gap: 6px; padding: 20px; border-radius: 18px; background: var(--color-surface); color: var(--color-text); text-decoration: none; }
a.stat:hover { box-shadow: 0 0 0 1px var(--color-field-border); }
.stat__label { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 500; color: var(--color-text-sub); }
.stat__value { font-size: 40px; line-height: 44px; font-weight: 700; letter-spacing: -0.03em; }
@media (max-width: 699px) { .stat { padding: 16px; } .stat__value { font-size: 32px; line-height: 36px; } }
</style>

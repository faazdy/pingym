<script setup>
import { RouterLink } from "vue-router";

defineProps({
  to: { type: String, required: true },
  label: { type: String, required: true },
  value: { type: Number, required: true },
  hint: { type: String, required: true },
});
</script>

<template>
  <RouterLink :to="to" class="stat">
    <span class="stat__label">{{ label }}</span>
    <span class="stat__value">{{ value }}</span>
    <span class="ui-hint">{{ hint }}</span>
  </RouterLink>
</template>

<style scoped>
.stat { display: flex; flex-direction: column; gap: 6px; padding: 20px; border-radius: 18px; background: var(--color-surface); color: var(--color-text); text-decoration: none; }
.stat:hover { box-shadow: 0 0 0 1px var(--color-field-border); }
.stat__label { font-size: 15px; font-weight: 500; color: var(--color-text-sub); }
.stat__value { font-size: 40px; line-height: 44px; font-weight: 700; letter-spacing: -0.03em; }
@media (max-width: 699px) { .stat { padding: 16px; } .stat__value { font-size: 32px; line-height: 36px; } }
</style>

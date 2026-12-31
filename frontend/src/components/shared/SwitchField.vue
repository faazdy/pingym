<script setup>
import { useId } from "vue";

defineProps({
  label: { type: String, required: true },
  hint: { type: String, required: true },
});
const checked = defineModel({ type: Boolean, required: true });
const hintId = useId();
</script>

<template>
  <label class="switch">
    <span class="switch__text">
      <span class="switch__label">{{ label }}</span>
      <span :id="hintId" class="ui-hint">{{ hint }}</span>
    </span>
    <input v-model="checked" type="checkbox" role="switch" class="switch__control" :aria-label="label" :aria-describedby="hintId" />
  </label>
</template>

<style scoped>
.switch { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px; cursor: pointer; }
.switch__text { display: flex; flex-direction: column; gap: 2px; }
.switch__label { font-size: 15px; font-weight: 500; }
.switch__control { appearance: none; position: relative; flex: none; width: 52px; height: 32px; margin: 0; border-radius: 16px; background: #8a8a85; cursor: pointer; transition: background 0.15s; }
.switch__control::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
.switch__control:checked { background: var(--color-ok-text); }
.switch__control:checked::after { transform: translateX(20px); }
@media (prefers-reduced-motion: reduce) { .switch__control, .switch__control::after { transition: none; } }
</style>

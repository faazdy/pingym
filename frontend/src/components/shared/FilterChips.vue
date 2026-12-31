<script setup>
defineProps({
  label: { type: String, required: true },
  // [{ value, label, count? }]
  options: { type: Array, required: true },
});
const selected = defineModel({ type: String, required: true });
</script>

<template>
  <div class="chips" role="group" :aria-label="label">
    <button v-for="option in options" :key="option.value" type="button" class="chip" :aria-pressed="option.value === selected" @click="selected = option.value">
      {{ option.label }}<span v-if="option.count != null" class="chip__count">{{ option.count }}</span>
    </button>
  </div>
</template>

<style scoped>
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border: 1px solid var(--color-field-border); border-radius: 22px; background: var(--color-surface); color: var(--color-text); font: 600 15px var(--font-sans); cursor: pointer; }
.chip[aria-pressed="true"] { border-color: var(--color-text); background: var(--color-text); color: #fff; }
.chip__count { font-weight: 500; opacity: 0.8; }
</style>

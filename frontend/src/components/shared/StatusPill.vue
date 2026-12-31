<script setup>
defineProps({
  label: { type: String, required: true },
  tone: { type: String, default: "neutral" }, // ok | warn | info | neutral | dark | brand
  dot: { type: Boolean, default: true },
});
</script>

<template>
  <span class="pill" :class="[`pill--${tone}`, { 'pill--dot': dot }]">{{ label }}</span>
</template>

<style scoped>
.pill { display: inline-flex; align-items: center; gap: 6px; min-height: 26px; padding: 2px 10px; border-radius: 13px; background: var(--color-fill); color: var(--color-text-body); font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.pill--dot::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pill--ok { background: var(--color-ok-bg); color: var(--color-ok-text); }
.pill--warn { background: var(--color-warn-bg); color: var(--color-warn-text); }
.pill--info { background: var(--color-info-bg); color: var(--color-info-text); }
.pill--dark { background: var(--color-text); color: #fff; }
.pill--brand { background: var(--color-secondary); color: #111; }
</style>

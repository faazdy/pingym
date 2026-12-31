<script setup>
import AppIcon from "./AppIcon.vue";

defineProps({ label: { type: String, required: true } });
const search = defineModel({ type: String, required: true });
</script>

<template>
  <div class="search">
    <AppIcon name="search" :size="18" :stroke-width="2" />
    <input v-model="search" type="search" class="ui-input" :aria-label="label" :placeholder="label" />
  </div>
</template>

<style scoped>
.search { position: relative; flex: 0 1 300px; min-width: min(100%, 240px); }
.search svg { position: absolute; top: 13px; left: 14px; color: var(--color-text-sub); pointer-events: none; }
.search .ui-input { min-height: 44px; padding-left: 42px; border-radius: 12px; background: var(--color-surface); font-size: 16px; }
</style>

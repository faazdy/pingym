<script setup>
import { getInitials } from "../../utils/format";

defineProps({
  name: { type: String, required: true },
  subtitle: { type: String, default: "" },
  tone: { type: String, default: "neutral" }, // neutral | info | dark
});
</script>

<template>
  <span class="person">
    <span class="person__avatar" :class="`person__avatar--${tone}`" aria-hidden="true">{{ getInitials(name) }}</span>
    <span class="person__text">
      <span class="person__name">{{ name }}<slot /></span>
      <span v-if="subtitle" class="ui-hint">{{ subtitle }}</span>
    </span>
  </span>
</template>

<style scoped>
.person { display: flex; align-items: center; gap: 10px; min-width: 0; text-align: left; }
.person__avatar { display: flex; align-items: center; justify-content: center; flex: none; width: 36px; height: 36px; border-radius: 50%; background: var(--color-fill); font-size: 13px; font-weight: 600; }
.person__avatar--info { background: var(--color-info-bg); color: var(--color-info-text); }
.person__avatar--dark { background: var(--color-text); color: #fff; }
.person__text { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
.person__name { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; }
</style>

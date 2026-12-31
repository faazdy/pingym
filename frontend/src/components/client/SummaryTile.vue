<script setup>
import { RouterLink } from "vue-router";
import AppIcon from "../shared/AppIcon.vue";

defineProps({
  to: { type: String, required: true },
  icon: { type: String, required: true },
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
});
</script>

<template>
  <RouterLink :to="to" class="tile">
    <AppIcon :name="icon" :size="24" />
    <div>
      <p class="tile__title">{{ title }}</p>
      <p class="tile__sub">{{ subtitle }}</p>
    </div>
  </RouterLink>
</template>

<style scoped>
.tile { display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 18px; background: var(--color-surface); color: var(--color-text); text-decoration: none; }
.tile:hover { box-shadow: 0 0 0 1px var(--color-field-border); }
.tile__title { font-weight: 600; }
.tile__sub { font-size: 13px; color: var(--color-text-sub); }

@media (min-width: 900px) {
  .tile { gap: 14px; padding: 20px; }
  .tile__title { font-size: 20px; }
  .tile__sub { font-size: 15px; }
}
</style>

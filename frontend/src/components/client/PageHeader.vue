<script setup>
import { RouterLink } from "vue-router";
import AppIcon from "./AppIcon.vue";

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  // Enlace para volver: { to, label }
  back: { type: Object, default: null },
});
</script>

<template>
  <header class="page-header" :class="{ 'page-header--back': back }">
    <RouterLink v-if="back" :to="back.to" class="page-header__back"><AppIcon name="chevronLeft" :size="18" :stroke-width="2.2" />{{ back.label }}</RouterLink>
    <div class="page-header__row">
      <div class="page-header__text">
        <h1 class="client-title">{{ title }}</h1>
        <p v-if="subtitle" class="client-sub">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.default" class="page-header__actions"><slot /></div>
    </div>
  </header>
</template>

<style scoped>
/* En móvil deja libre la esquina del botón "Mi cuenta"; con enlace de volver, el título ya queda debajo */
.page-header { display: flex; flex-direction: column; gap: 4px; min-height: 44px; padding-right: 56px; }
.page-header--back { padding-right: 0; }
.page-header__back { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; min-height: 44px; margin-left: -4px; color: var(--color-text-sub); font-size: 15px; font-weight: 500; text-decoration: none; }
.page-header__back:hover { color: var(--color-text); }
.page-header__row { display: flex; align-items: center; justify-content: space-between; gap: 12px 16px; }
.page-header__text { min-width: 0; }
.page-header__actions { display: flex; gap: 10px; flex: none; }

@media (min-width: 900px) {
  .page-header { padding-right: 0; }
}
</style>

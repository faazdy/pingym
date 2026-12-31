<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
});
</script>

<template>
  <header class="header">
    <div class="header__text">
      <h1 class="ui-title">{{ title }}</h1>
      <p v-if="subtitle" class="header__sub">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.default" class="header__actions"><slot /></div>
  </header>
</template>

<style scoped>
.header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
.header__text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.header__sub { color: var(--color-text-sub); }
.header__actions { display: flex; flex-wrap: wrap; gap: 10px; }
</style>

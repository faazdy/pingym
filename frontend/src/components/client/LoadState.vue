<script setup>
// Muestra "cargando" o el error con reintento; si no hay ninguno, el contenido.
defineProps({
  loading: { type: Boolean, required: true },
  error: { type: String, required: true },
});
defineEmits(["retry"]);
</script>

<template>
  <div v-if="loading" class="skeleton" role="status">
    <span class="skeleton__text">Cargando…</span>
    <div v-for="n in 3" :key="n" class="skeleton__block" />
  </div>
  <div v-else-if="error" class="client-card failure" role="alert">
    <p>{{ error }}</p>
    <button type="button" class="client-btn" @click="$emit('retry')">Reintentar</button>
  </div>
  <slot v-else />
</template>

<style scoped>
.skeleton { display: flex; flex-direction: column; gap: 12px; }
.skeleton__text { font-size: 15px; color: var(--color-text-sub); }
.skeleton__block { height: 76px; border-radius: var(--radius-list); background: var(--color-fill); }
.failure { display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
</style>

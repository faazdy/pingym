<script setup>
defineProps({
  size: { type: Number, required: true },
  alt: { type: String, default: "" },
});
</script>

<template>
  <!-- El logo es negro y amarillo sin fondo: el recuadro blanco lo hace legible sobre cualquier color -->
  <span class="logo" :style="{ width: `${size}px`, height: `${size}px`, borderRadius: `${size / 5}px` }">
    <img src="/logo.png" :alt="alt" />
  </span>
</template>

<style scoped>
.logo { display: flex; align-items: center; justify-content: center; flex: none; background: #fff; }
.logo img { width: 90%; height: 90%; object-fit: contain; }
</style>

<script setup>
import penguins from "../../assets/images/content/penguins.png";

defineProps({
  size: { type: Number, required: true },
  alt: { type: String, default: "" },
});
</script>

<template>
  <span class="logo" :style="{ width: `${size}px`, height: `${size}px`, borderRadius: `${size / 4}px` }">
    <img :src="penguins" :alt="alt" />
  </span>
</template>

<style scoped>
.logo { display: flex; align-items: center; justify-content: center; flex: none; background: var(--color-secondary); }
.logo img { width: 84%; object-fit: contain; }
</style>

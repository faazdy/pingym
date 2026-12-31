<script setup>
import StatusPill from "../shared/StatusPill.vue";

defineProps({ active: { type: Boolean, required: true } });
</script>

<template><StatusPill :label="active ? 'Activo' : 'Inactivo'" :tone="active ? 'ok' : 'neutral'" /></template>

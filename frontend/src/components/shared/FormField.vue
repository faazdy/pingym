<script setup>
import { useId } from "vue";

defineOptions({ inheritAttrs: false });
defineProps({
  label: { type: String, required: true },
  hint: { type: String, default: "" },
});
const model = defineModel({ type: [String, Number], default: "" });
const id = useId();
</script>

<template>
  <!-- Con contenido (<option>) es un desplegable; sin él, un campo de texto. Los demás atributos pasan al control -->
  <div class="ui-field">
    <label :for="id">{{ label }}</label>
    <select v-if="$slots.default" :id="id" v-model="model" class="ui-input" v-bind="$attrs"><slot /></select>
    <input v-else :id="id" v-model="model" class="ui-input" autocomplete="off" v-bind="$attrs" />
    <p v-if="hint" class="ui-hint">{{ hint }}</p>
  </div>
</template>

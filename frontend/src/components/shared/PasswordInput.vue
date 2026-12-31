<script setup>
import { ref } from "vue";
import AppIcon from "./AppIcon.vue";

defineProps({
  autocomplete: { type: String, required: true },
  required: { type: Boolean, default: true },
});
defineOptions({ inheritAttrs: false });
const password = defineModel({ type: String, required: true });
const isVisible = ref(false);
</script>

<template>
  <div class="password">
    <input
      v-bind="$attrs"
      v-model="password"
      class="ui-input"
      :type="isVisible ? 'text' : 'password'"
      :autocomplete="autocomplete"
      :required="required"
    />
    <button
      type="button"
      class="ui-icon-btn"
      :aria-label="isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      @click="isVisible = !isVisible"
    >
      <AppIcon name="eye" :fill="isVisible ? 'var(--color-secondary)' : 'none'" />
    </button>
  </div>
</template>

<style scoped>
.password { position: relative; }
.password .ui-input { padding-right: 56px; }
.password .ui-icon-btn { position: absolute; top: 3px; right: 3px; color: var(--color-text-sub); }
</style>

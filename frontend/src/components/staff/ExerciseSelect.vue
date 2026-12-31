<script setup>
import { computed } from "vue";
import { groupByMuscle } from "../../utils/exercises";
import FormField from "../shared/FormField.vue";

const props = defineProps({ exercises: { type: Array, required: true } });
const exerciseId = defineModel({ type: String, required: true });
const groups = computed(() => groupByMuscle(props.exercises));
</script>

<template>
  <FormField v-model="exerciseId" label="Ejercicio" required>
    <option value="" disabled>Elige un ejercicio…</option>
    <optgroup v-for="group in groups" :key="group.name" :label="group.name">
      <option v-for="exercise in group.exercises" :key="exercise.id" :value="exercise.id">{{ exercise.name }}</option>
    </optgroup>
  </FormField>
</template>

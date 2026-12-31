<script setup>
import { ref } from "vue";
import api from "../../services/api";
import { getApiMessage } from "../../utils/apiError";
import { MUSCLE_GROUPS } from "../../utils/exercises";
import AppDialog from "./AppDialog.vue";

const emit = defineEmits(["saved", "close"]);

const form = ref({ name: "", muscle_group: "", description: "" });
const error = ref("");
const saving = ref(false);

async function save() {
  saving.value = true;
  error.value = "";
  try {
    const { data } = await api.post("/exercises", {
      name: form.value.name,
      muscle_group: form.value.muscle_group || null,
      description: form.value.description || null,
    });
    emit("saved", data);
  } catch (err) {
    error.value = getApiMessage(err, "No se creó el ejercicio. Inténtalo de nuevo.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog title="Nuevo ejercicio" @close="emit('close')">
    <form class="client-form" @submit.prevent="save">
      <div class="client-field">
        <label for="exercise-name">Nombre</label>
        <input id="exercise-name" v-model.trim="form.name" class="client-input" placeholder="Ej.: Press de banca" required />
      </div>
      <div class="client-field">
        <label for="exercise-group">Grupo muscular</label>
        <select id="exercise-group" v-model="form.muscle_group" class="client-input">
          <option value="">Sin grupo</option>
          <option v-for="group in MUSCLE_GROUPS" :key="group">{{ group }}</option>
        </select>
      </div>
      <div class="client-field">
        <label for="exercise-description">Descripción (opcional)</label>
        <textarea id="exercise-description" v-model.trim="form.description" class="client-input" rows="2" />
      </div>
      <p v-if="error" class="client-error" role="alert">{{ error }}</p>
      <div class="client-actions">
        <button type="submit" class="client-btn" :disabled="saving">Crear ejercicio</button>
        <button type="button" class="client-btn client-btn--text" @click="emit('close')">Cancelar</button>
      </div>
    </form>
  </AppDialog>
</template>

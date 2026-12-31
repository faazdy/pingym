<script setup>
import { ref } from "vue";
import api from "../../services/api";
import { getApiMessage } from "../../utils/apiError";
import AppDialog from "./AppDialog.vue";

// Con `routine` se edita; sin ella se crea una nueva
const props = defineProps({ routine: { type: Object, default: null } });
const emit = defineEmits(["saved", "close"]);

const form = ref({ name: props.routine?.name ?? "", description: props.routine?.description ?? "" });
const error = ref("");
const saving = ref(false);

async function save() {
  saving.value = true;
  error.value = "";
  try {
    const { data } = props.routine
      ? await api.put(`/routines/${props.routine.id}`, form.value)
      : await api.post("/routines", form.value);
    emit("saved", data);
  } catch (err) {
    error.value = getApiMessage(err, "No se guardó la rutina. Inténtalo de nuevo.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppDialog :title="routine ? 'Editar rutina' : 'Nueva rutina'" @close="emit('close')">
    <form class="ui-form" @submit.prevent="save">
      <div class="ui-field">
        <label for="routine-name">Nombre</label>
        <input id="routine-name" v-model.trim="form.name" class="ui-input" placeholder="Ej.: Tren superior" required />
      </div>
      <div class="ui-field">
        <label for="routine-description">Descripción (opcional)</label>
        <textarea id="routine-description" v-model.trim="form.description" class="ui-input" rows="2" placeholder="Ej.: Empuje y tirón" />
      </div>
      <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
      <div class="ui-actions">
        <button type="submit" class="ui-btn" :disabled="saving">{{ routine ? "Guardar cambios" : "Crear rutina" }}</button>
        <button type="button" class="ui-btn ui-btn--text" @click="emit('close')">Cancelar</button>
      </div>
    </form>
  </AppDialog>
</template>

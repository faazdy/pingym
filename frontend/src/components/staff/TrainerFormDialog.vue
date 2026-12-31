<script setup>
import { ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";
import PasswordInput from "../shared/PasswordInput.vue";

// Con `trainer` se edita; sin él se crea uno nuevo
const props = defineProps({ trainer: { type: Object, default: null } });
const emit = defineEmits(["saved", "close"]);

const form = ref({ name: props.trainer?.name ?? "", email: props.trainer?.email ?? "" });
const password = ref("");

const save = async () => {
  if (props.trainer) await api.put(`/trainers/${props.trainer.id}`, form.value);
  else await api.post("/trainers", { ...form.value, password: password.value });
  emit("saved", props.trainer ? "Entrenador actualizado" : "Entrenador creado");
};
</script>

<template>
  <FormDialog :title="trainer ? 'Editar entrenador' : 'Nuevo entrenador'" :width="440" :submit-label="trainer ? 'Guardar cambios' : 'Crear entrenador'" :save="save" @close="emit('close')">
    <FormField v-model.trim="form.name" label="Nombre completo" required />
    <FormField v-model.trim="form.email" label="Correo" type="email" required />
    <div v-if="!trainer" class="ui-field">
      <label for="trainer-password">Contraseña temporal</label>
      <PasswordInput id="trainer-password" v-model="password" autocomplete="new-password" />
      <p class="ui-hint">Compártela con el entrenador para que pueda entrar.</p>
    </div>
  </FormDialog>
</template>

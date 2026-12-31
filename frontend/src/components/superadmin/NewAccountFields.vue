<script setup>
import { useId } from "vue";
import FormField from "../shared/FormField.vue";
import PasswordInput from "../shared/PasswordInput.vue";

defineProps({ passwordHint: { type: String, required: true } });
// { name, email, password }
const account = defineModel({ type: Object, required: true });
const passwordId = useId();
</script>

<template>
  <div class="form-pair">
    <FormField v-model.trim="account.name" label="Nombre" required />
    <FormField v-model.trim="account.email" label="Correo" type="email" required />
  </div>
  <div class="ui-field">
    <label :for="passwordId">Contraseña temporal</label>
    <PasswordInput :id="passwordId" v-model="account.password" autocomplete="new-password" minlength="8" />
    <p class="ui-hint">Mínimo 8 caracteres. {{ passwordHint }}</p>
  </div>
</template>

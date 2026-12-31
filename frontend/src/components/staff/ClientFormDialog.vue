<script setup>
import { ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";
import PasswordInput from "../shared/PasswordInput.vue";

const props = defineProps({
  // Con `client` se edita; sin él se crea uno nuevo
  client: { type: Object, default: null },
  plans: { type: Array, required: true },
});
const emit = defineEmits(["saved", "delete", "close"]);

const form = ref({
  name: props.client?.name ?? "",
  email: props.client?.email ?? "",
  phone: props.client?.phone ?? "",
  address: props.client?.address ?? "",
  eps: props.client?.eps ?? "",
  emergency_contact: props.client?.emergency_contact ?? "",
});
const password = ref("");
const planId = ref("");

const createClient = async () => {
  const { data } = await api.post("/auth/register-user", { ...form.value, password: password.value, role: "client" });
  if (!planId.value) return "Cliente creado";
  try {
    await api.post("/memberships/assign", { client_id: data.profile.id, membership_id: planId.value });
    return "Cliente creado con su membresía";
  } catch {
    // El cliente ya existe: repetir el formulario daría "email ya registrado"
    return "Cliente creado, pero sin membresía. Asígnala desde Membresías.";
  }
};

const save = async () => {
  if (!props.client) return emit("saved", await createClient());
  await api.put(`/clients/detail/${props.client.id}`, form.value);
  emit("saved", "Cliente actualizado");
};
</script>

<template>
  <FormDialog
    :title="client ? 'Editar cliente' : 'Nuevo cliente'"
    :subtitle="client ? client.email : 'Podrá entrar a la app con su correo.'"
    :width="560"
    :submit-label="client ? 'Guardar cambios' : 'Crear cliente'"
    :save="save"
    @close="emit('close')"
  >
    <fieldset class="form-group">
      <legend class="form-group__title">Datos personales</legend>
      <FormField v-model.trim="form.name" label="Nombre completo" required />
      <div class="form-pair">
        <FormField v-model.trim="form.email" label="Correo" type="email" required />
        <FormField v-model.trim="form.phone" label="Teléfono" type="tel" />
      </div>
      <FormField v-model.trim="form.address" label="Dirección" />
    </fieldset>
    <fieldset class="form-group">
      <legend class="form-group__title">Salud y emergencia</legend>
      <div class="form-pair">
        <FormField v-model.trim="form.eps" label="EPS" />
        <FormField v-model.trim="form.emergency_contact" label="Contacto de emergencia" />
      </div>
    </fieldset>
    <fieldset v-if="!client" class="form-group">
      <legend class="form-group__title">Membresía y acceso</legend>
      <FormField v-model="planId" label="Membresía inicial">
        <option value="">Sin membresía por ahora</option>
        <option v-for="plan in plans" :key="plan.id" :value="plan.id">{{ plan.name }} · {{ plan.duration_days }} días</option>
      </FormField>
      <div class="ui-field">
        <label for="client-password">Contraseña temporal</label>
        <PasswordInput id="client-password" v-model="password" autocomplete="new-password" />
        <p class="ui-hint">Compártela con el cliente para que pueda entrar.</p>
      </div>
    </fieldset>
    <template v-if="client" #extra>
      <button type="button" class="ui-btn ui-btn--text ui-btn--small ui-danger-text" @click="emit('delete')">Eliminar cliente…</button>
    </template>
  </FormDialog>
</template>

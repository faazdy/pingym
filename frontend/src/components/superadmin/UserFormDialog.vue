<script setup>
import { computed, ref } from "vue";
import api from "../../services/api";
import { ROLES, getRole } from "../../utils/roles";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";
import PasswordInput from "../shared/PasswordInput.vue";
import SwitchField from "../shared/SwitchField.vue";

const props = defineProps({
  user: { type: Object, required: true },
  gyms: { type: Array, required: true },
});
const emit = defineEmits(["saved", "delete", "close"]);

const form = ref({ name: props.user.name, email: props.user.email, phone: props.user.phone ?? "", is_active: props.user.is_active });
const initialRole = getRole(props.user);
const role = ref(initialRole);
const gymId = ref(props.user.gym_id ?? "");
const password = ref("");

const isIndependent = computed(() => role.value === "independent");
const isClient = computed(() => ["client", "independent"].includes(role.value));
const leavesGymAsClient = computed(
  () => initialRole === "client" && (role.value !== "client" || gymId.value !== props.user.gym_id),
);

const save = async () => {
  await api.put(`/superadmin/users/${props.user.id}`, {
    ...form.value,
    phone: isClient.value ? form.value.phone : undefined,
    role: isIndependent.value ? "client" : role.value,
    gym_id: isIndependent.value ? null : gymId.value,
    password: password.value || undefined,
  });
  emit("saved", "Usuario actualizado");
};
</script>

<template>
  <FormDialog title="Editar usuario" :subtitle="user.email" :width="560" submit-label="Guardar cambios" :save="save" @close="emit('close')">
    <fieldset class="form-group">
      <legend class="form-group__title">Datos personales</legend>
      <FormField v-model.trim="form.name" label="Nombre" required />
      <div class="form-pair">
        <FormField v-model.trim="form.email" label="Correo" type="email" required />
        <FormField v-if="isClient" v-model.trim="form.phone" label="Teléfono" type="tel" />
      </div>
    </fieldset>

    <fieldset class="form-group">
      <legend class="form-group__title">Rol y gimnasio</legend>
      <div class="form-pair">
        <FormField v-model="role" label="Rol">
          <option v-for="option in ROLES" :key="option.value" :value="option.value">{{ option.label }}</option>
        </FormField>
        <FormField v-if="!isIndependent" v-model="gymId" label="Gimnasio" required>
          <option value="" disabled>Elige un gimnasio…</option>
          <option v-for="gym in gyms" :key="gym.id" :value="gym.id">{{ gym.name }}</option>
        </FormField>
      </div>
      <p class="ui-hint">Un usuario independiente no pertenece a ningún gimnasio. Para hacerlo superadmin, usa la sección Superadmins.</p>
      <p v-if="leavesGymAsClient" class="ui-hint" role="status"><strong>Dejará de ser cliente de {{ user.gym_name }}:</strong> perderá su membresía, su casillero y las rutinas asignadas. Conserva su progreso.</p>
    </fieldset>

    <fieldset class="form-group">
      <legend class="form-group__title">Acceso</legend>
      <SwitchField v-model="form.is_active" label="Cuenta activa" hint="Si la desactivas, no podrá iniciar sesión, pero no se borra nada." />
      <div class="ui-field">
        <label for="user-password">Nueva contraseña (opcional)</label>
        <PasswordInput id="user-password" v-model="password" autocomplete="new-password" minlength="8" :required="false" />
        <p class="ui-hint">Mínimo 8 caracteres. Déjala vacía para no cambiarla.</p>
      </div>
    </fieldset>

    <template #extra>
      <button type="button" class="ui-btn ui-btn--text ui-btn--small ui-danger-text" @click="emit('delete')">Eliminar usuario…</button>
    </template>
  </FormDialog>
</template>

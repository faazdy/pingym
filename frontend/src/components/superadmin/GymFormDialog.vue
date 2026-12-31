<script setup>
import { computed, ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";
import SwitchField from "../shared/SwitchField.vue";
import NewAccountFields from "./NewAccountFields.vue";

const props = defineProps({
  gym: { type: Object, default: null }, // sin gym se crea uno nuevo
  staff: { type: Array, default: () => [] }, // admins y entrenadores del gym
});
const emit = defineEmits(["saved", "delete", "close"]);

const form = ref({ name: props.gym?.name ?? "", address: props.gym?.address ?? "", phone: props.gym?.phone ?? "" });
const isActive = ref(props.gym?.is_active ?? true);

const currentAdminId = props.gym?.admin?.id ?? "";
const adminSource = ref(props.staff.length ? "existing" : "new");
const adminId = ref(currentAdminId);
const newAdmin = ref({ name: "", email: "", password: "" });
const replacesAdmin = computed(() => Boolean(currentAdminId) && (adminSource.value === "new" || adminId.value !== currentAdminId));

const save = async () => {
  if (!props.gym) {
    await api.post("/superadmin/create-gym", { gym: form.value, admin: newAdmin.value });
    return emit("saved", "Gimnasio creado");
  }
  const changes = { ...form.value, is_active: isActive.value };
  if (adminSource.value === "new") changes.admin = newAdmin.value;
  else if (adminId.value !== currentAdminId) changes.admin_id = adminId.value;
  await api.put(`/superadmin/gyms/${props.gym.id}`, changes);
  emit("saved", "Gimnasio actualizado");
};
</script>

<template>
  <FormDialog
    :title="gym ? 'Editar gimnasio' : 'Nuevo gimnasio'"
    :subtitle="gym ? 'Cambia los datos y el administrador de este gimnasio.' : 'Crea el gimnasio y la cuenta de su administrador.'"
    :width="560"
    :submit-label="gym ? 'Guardar cambios' : 'Crear gimnasio'"
    :save="save"
    @close="emit('close')"
  >
    <FormField v-model.trim="form.name" label="Nombre del gimnasio" required />
    <div class="form-pair">
      <FormField v-model.trim="form.address" label="Dirección" />
      <FormField v-model.trim="form.phone" label="Teléfono" type="tel" />
    </div>

    <fieldset class="form-group">
      <legend class="form-group__title">Administrador del gimnasio</legend>
      <div v-if="staff.length" class="segments">
        <label class="segment"><input v-model="adminSource" type="radio" value="existing" name="admin-source" />Usuario existente</label>
        <label class="segment"><input v-model="adminSource" type="radio" value="new" name="admin-source" />Crear nuevo admin</label>
      </div>
      <FormField
        v-if="adminSource === 'existing'"
        v-model="adminId"
        label="Administrador"
        hint="Puede gestionar clientes, entrenadores, membresías y casilleros de este gimnasio."
        required
      >
        <option v-if="!currentAdminId" value="" disabled>Elige a alguien del equipo…</option>
        <option v-for="person in staff" :key="person.id" :value="person.id">{{ person.name }} · {{ person.email }}</option>
      </FormField>
      <NewAccountFields v-else v-model="newAdmin" password-hint="Compártela con el administrador para que pueda entrar." />
      <p v-if="replacesAdmin" class="ui-hint" role="status">{{ gym.admin.name }} dejará de ser administrador y pasará a ser entrenador.</p>
    </fieldset>

    <SwitchField v-if="gym" v-model="isActive" label="Gimnasio activo" hint="Si lo desactivas, su admin, entrenadores y clientes no podrán iniciar sesión." />

    <template v-if="gym" #extra>
      <button type="button" class="ui-btn ui-btn--text ui-btn--small ui-danger-text" @click="emit('delete')">Eliminar gimnasio…</button>
    </template>
  </FormDialog>
</template>

<style scoped>
.segments { display: grid; grid-template-columns: 1fr 1fr; padding: 2px; border-radius: 10px; background: var(--color-fill); }
.segment { display: flex; align-items: center; justify-content: center; min-height: 44px; padding: 4px 8px; border-radius: 8px; font-size: 15px; font-weight: 600; text-align: center; cursor: pointer; }
.segment input { position: absolute; opacity: 0; pointer-events: none; }
.segment:has(input:checked) { background: var(--color-surface); box-shadow: 0 1px 3px rgba(17, 17, 17, 0.15); }
.segment:has(input:focus-visible) { outline: 2px solid var(--color-text); outline-offset: 2px; }
</style>

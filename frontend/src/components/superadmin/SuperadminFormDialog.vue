<script setup>
import { ref } from "vue";
import api from "../../services/api";
import AppIcon from "../shared/AppIcon.vue";
import FormDialog from "../shared/FormDialog.vue";
import NewAccountFields from "./NewAccountFields.vue";

const emit = defineEmits(["saved", "close"]);

const account = ref({ name: "", email: "", password: "" });
const understands = ref(false);

const save = async () => {
  await api.post("/superadmin/superadmins", account.value);
  emit("saved", "Superadmin agregado");
};
</script>

<template>
  <FormDialog title="Agregar superadmin" subtitle="Crea su cuenta y compártele la contraseña." :width="480" submit-label="Agregar superadmin" :disabled="!understands" :save="save" @close="emit('close')">
    <NewAccountFields v-model="account" password-hint="Compártela por un medio seguro." />
    <p class="warning"><AppIcon name="shield" :size="20" />Un superadmin puede ver, editar y eliminar todos los gimnasios y usuarios de Pingym.</p>
    <label class="check"><input v-model="understands" type="checkbox" />Entiendo que tendrá acceso total a la plataforma</label>
  </FormDialog>
</template>

<style scoped>
.warning { display: flex; gap: 10px; padding: 14px; border-radius: 12px; background: var(--color-warn-bg); color: var(--color-warn-text); font-size: 15px; line-height: 20px; }
.warning svg { flex: none; }
.check { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 15px; cursor: pointer; }
.check input { flex: none; width: 22px; height: 22px; accent-color: var(--color-text); }
</style>

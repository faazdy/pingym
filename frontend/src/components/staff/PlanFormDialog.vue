<script setup>
import { ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";

// Con `plan` se edita; sin él se crea uno nuevo
const props = defineProps({ plan: { type: Object, default: null } });
const emit = defineEmits(["saved", "close"]);

const form = ref({ name: props.plan?.name ?? "", days: props.plan?.duration_days ?? 30 });

const save = async () => {
  const plan = { name: form.value.name, duration_days: Number(form.value.days) };
  if (props.plan) await api.put(`/memberships/${props.plan.id}`, plan);
  else await api.post("/memberships", plan);
  emit("saved", props.plan ? "Plan actualizado" : "Plan creado");
};
</script>

<template>
  <FormDialog
    :title="plan ? 'Editar plan' : 'Nuevo plan'"
    :subtitle="plan ? 'Las membresías ya asignadas conservan su fecha de fin.' : ''"
    :width="440"
    :submit-label="plan ? 'Guardar cambios' : 'Crear plan'"
    :save="save"
    @close="emit('close')"
  >
    <FormField v-model.trim="form.name" label="Nombre" placeholder="Ej.: Mensual" required />
    <FormField v-model="form.days" label="Duración en días" type="number" min="1" max="3650" step="1" required />
  </FormDialog>
</template>

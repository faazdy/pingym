<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { pluralize } from "../../utils/format";
import ConfirmDialog from "../shared/ConfirmDialog.vue";

const props = defineProps({ routine: { type: Object, required: true } });
const emit = defineEmits(["deleted", "close"]);

const auth = useAuthStore();
const assignedCount = ref(null);

// Se vuelve a consultar porque otra persona pudo asignarla después de cargar la lista
onMounted(async () => {
  try {
    const { data } = await api.get(`/routines/gym/${auth.user.gym_id}`);
    assignedCount.value = data.find((routine) => routine.id === props.routine.id)?.assigned_count ?? 0;
  } catch {
    assignedCount.value = props.routine.assigned_count ?? 0;
  }
});

const message = computed(() => {
  if (!assignedCount.value) return "No está asignada a ningún cliente.";
  const verb = assignedCount.value === 1 ? "dejará" : "dejarán";
  return `Está asignada a ${pluralize(assignedCount.value, "cliente", "clientes")} y ${verb} de verla. Su progreso se conserva.`;
});

const deleteRoutine = async () => {
  await api.delete(`/routines/${props.routine.id}`);
  emit("deleted");
};
</script>

<template>
  <ConfirmDialog v-if="assignedCount !== null" :title="`¿Eliminar ${routine.name}?`" :message="message" confirm-label="Eliminar rutina" :action="deleteRoutine" @close="emit('close')" />
</template>

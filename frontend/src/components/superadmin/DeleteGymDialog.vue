<script setup>
import { computed, ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";

const props = defineProps({ gym: { type: Object, required: true } });
const emit = defineEmits(["saved", "close"]);

const typedName = ref("");
const isConfirmed = computed(() => typedName.value.trim() === props.gym.name.trim());

const save = async () => {
  await api.delete(`/superadmin/gyms/${props.gym.id}`);
  emit("saved", "Gimnasio eliminado");
};
</script>

<template>
  <FormDialog :title="`¿Eliminar ${gym.name}?`" :width="440" submit-label="Eliminar gimnasio" danger :disabled="!isConfirmed" :save="save" @close="emit('close')">
    <p class="ui-sub">Su administrador, entrenadores y clientes perderán el acceso y se borrarán sus datos del gimnasio. No se puede deshacer.</p>
    <div class="ui-field">
      <label for="gym-name-confirmation">Escribe <strong>{{ gym.name }}</strong> para confirmar</label>
      <input id="gym-name-confirmation" v-model="typedName" class="ui-input" autocomplete="off" />
    </div>
  </FormDialog>
</template>

<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useAuthStore } from "../../stores/auth.store";
import { describeRoutine, isOwnRoutine } from "../../utils/routines";
import AppIcon from "./AppIcon.vue";
import OptionsMenu from "./OptionsMenu.vue";

const props = defineProps({ routine: { type: Object, required: true } });
const emit = defineEmits(["add-exercise", "edit", "delete"]);

const auth = useAuthStore();
const isOwn = computed(() => isOwnRoutine(props.routine, auth.user));
const options = [
  { label: "Agregar ejercicio", icon: "plus", action: () => emit("add-exercise") },
  { label: "Editar", icon: "edit", action: () => emit("edit") },
  { label: "Eliminar…", icon: "trash", danger: true, action: () => emit("delete") },
];
</script>

<template>
  <!-- En móvil, deslizar la fila descubre "Eliminar"; en escritorio está en el menú -->
  <li class="swipe" :class="{ 'swipe--own': isOwn }">
    <div class="swipe__row">
      <RouterLink :to="`/routines/${routine.id}`" class="client-row">
        <span class="client-tile" :class="{ 'client-tile--brand': !isOwn }"><AppIcon :name="isOwn ? 'personal' : 'dumbbell'" /></span>
        <span class="client-row__text">
          <span class="client-row__title">{{ routine.name }}</span>
          <span class="client-sub">{{ describeRoutine(routine, auth.user) }}</span>
        </span>
        <AppIcon name="chevronRight" :size="16" :stroke-width="2.2" class="swipe__chevron" :class="{ 'only-mobile': isOwn }" />
      </RouterLink>
      <OptionsMenu v-if="isOwn" class="only-desktop swipe__menu" :label="`Más opciones de ${routine.name}`" :options="options" />
    </div>
    <button v-if="isOwn" type="button" class="swipe__delete only-mobile" :aria-label="`Eliminar ${routine.name}`" @click="emit('delete')">Eliminar</button>
  </li>
</template>

<style scoped>
.swipe { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.swipe::-webkit-scrollbar { display: none; }
.swipe__row { display: flex; align-items: center; flex: 0 0 100%; min-width: 0; scroll-snap-align: start; background: var(--color-surface); }
.swipe__chevron { color: var(--color-icon-muted); }
.swipe__delete { flex: 0 0 104px; border: 0; background: var(--color-error); color: #fff; font: 600 15px var(--font-sans); scroll-snap-align: end; cursor: pointer; }
.swipe__menu { margin-right: 8px; }
</style>

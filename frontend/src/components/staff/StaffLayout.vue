<script setup>
import { computed } from "vue";
import { useAuthStore } from "../../stores/auth.store";
import SidebarLayout from "../shared/SidebarLayout.vue";

const auth = useAuthStore();

// `adminOnly`: secciones que el entrenador no puede usar
const GROUPS = [
  { items: [{ to: "/dashboard", icon: "home", label: "Inicio" }] },
  {
    name: "Personas",
    items: [
      { to: "/clients", icon: "people", label: "Clientes" },
      { to: "/trainers", icon: "dumbbell", label: "Entrenadores", adminOnly: true },
    ],
  },
  {
    name: "Gimnasio",
    items: [
      { to: "/memberships", icon: "card", label: "Membresías", adminOnly: true },
      { to: "/lockers", icon: "locker", label: "Casilleros", adminOnly: true },
      { to: "/attendance", icon: "calendar", label: "Asistencia" },
      { to: "/qr", icon: "qr", label: "QR de registro", adminOnly: true },
    ],
  },
  {
    name: "Entrenamiento",
    items: [
      { to: "/routines", icon: "clipboard", label: "Rutinas" },
      { to: "/progress", icon: "trend", label: "Progreso" },
    ],
  },
  { name: "Comunicación", items: [{ to: "/posts", icon: "news", label: "Noticias" }] },
];

const groups = computed(() =>
  GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => auth.isAdmin || !item.adminOnly) })),
);
</script>

<template>
  <SidebarLayout :title="auth.user?.gym_name ?? 'Pingym'" :subtitle="auth.isAdmin ? 'Administrador' : 'Entrenador'" :groups="groups">
    <slot />
  </SidebarLayout>
</template>

<script setup>
import SidebarLayout from "../shared/SidebarLayout.vue";

const GROUPS = [
  {
    items: [
      { to: "/superadmin", icon: "grid", label: "Resumen", exact: true },
      { to: "/superadmin/gyms", icon: "building", label: "Gimnasios" },
      { to: "/superadmin/users", icon: "people", label: "Usuarios" },
      { to: "/superadmin/superadmins", icon: "shield", label: "Superadmins" },
    ],
  },
];
</script>

<template>
  <SidebarLayout title="Pingym" subtitle="Superadmin" :groups="GROUPS" dark><slot /></SidebarLayout>
</template>

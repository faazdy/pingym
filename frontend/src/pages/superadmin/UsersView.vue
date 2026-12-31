<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { matchesSearch } from "../../utils/format";
import { ROLES, getRole, getRoleInfo } from "../../utils/roles";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import FilterChips from "../../components/shared/FilterChips.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SearchInput from "../../components/shared/SearchInput.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import ActivePill from "../../components/superadmin/ActivePill.vue";
import SuperadminLayout from "../../components/superadmin/SuperadminLayout.vue";
import UserFormDialog from "../../components/superadmin/UserFormDialog.vue";

const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const users = ref([]);
const gyms = ref([]);
const roleFilter = ref("all");
const search = ref("");

const { loading, error, load, retry } = useLoader(async () => {
  const [userList, gymList] = await Promise.all([api.get("/superadmin/users"), api.get("/superadmin/gyms")]);
  users.value = userList.data;
  gyms.value = gymList.data;
});
onMounted(load);

const FILTER_ORDER = ["admin", "trainer", "client", "independent"];
const filters = computed(() => [
  { value: "all", label: "Todos", count: users.value.length },
  ...FILTER_ORDER.map((value) => ({
    value,
    label: ROLES.find((role) => role.value === value).plural,
    count: users.value.filter((user) => getRole(user) === value).length,
  })),
]);
const visibleUsers = computed(() =>
  users.value.filter(
    (user) =>
      (roleFilter.value === "all" || getRole(user) === roleFilter.value) && matchesSearch(search.value, user.name, user.email),
  ),
);

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const deleteUser = async () => {
  await api.delete(`/superadmin/users/${dialogItem.value.id}`);
  onSaved("Usuario eliminado");
};
</script>

<template>
  <SuperadminLayout>
    <div class="ui-page">
      <SectionHeader title="Usuarios" subtitle="Todas las personas de la plataforma, menos los superadmins." />

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="ui-toolbar">
          <FilterChips v-model="roleFilter" label="Filtrar por rol" :options="filters" />
          <SearchInput v-model="search" label="Buscar por nombre o correo" />
        </div>
        <table v-if="visibleUsers.length" class="ui-table">
          <thead>
            <tr>
              <th scope="col">Usuario</th><th scope="col">Rol</th><th scope="col">Gimnasio</th><th scope="col">Estado</th>
              <th scope="col"><span class="visually-hidden">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in visibleUsers" :key="user.id">
              <th scope="row"><PersonLabel :name="user.name" :subtitle="user.email" /></th>
              <td data-label="Rol"><StatusPill :label="getRoleInfo(user).label" :tone="getRoleInfo(user).tone" :dot="false" /></td>
              <td data-label="Gimnasio"><span :class="{ 'ui-sub': !user.gym_name }">{{ user.gym_name ?? "Sin gimnasio" }}</span></td>
              <td data-label="Estado"><ActivePill :active="user.is_active" /></td>
              <td>
                <div class="ui-table__actions">
                  <button type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Editar a ${user.name}`" @click="openDialog('form', user)">Editar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="ui-card ui-sub">Nadie coincide con esta búsqueda.</p>
      </LoadState>
    </div>

    <UserFormDialog v-if="dialog === 'form'" :user="dialogItem" :gyms="gyms" @saved="onSaved" @delete="openDialog('delete', dialogItem)" @close="closeDialog" />
    <ConfirmDialog
      v-if="dialog === 'delete'"
      :title="`¿Eliminar a ${dialogItem.name}?`"
      message="Se borrará su cuenta y no podrá volver a entrar. Esta acción no se puede deshacer."
      confirm-label="Eliminar usuario"
      :action="deleteUser"
      @close="closeDialog"
    />
  </SuperadminLayout>
</template>

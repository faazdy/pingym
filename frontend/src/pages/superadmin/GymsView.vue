<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import api from "../../services/api";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatFullDate, matchesSearch, pluralize } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SearchInput from "../../components/shared/SearchInput.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import ActivePill from "../../components/superadmin/ActivePill.vue";
import DeleteGymDialog from "../../components/superadmin/DeleteGymDialog.vue";
import GymFormDialog from "../../components/superadmin/GymFormDialog.vue";
import SuperadminLayout from "../../components/superadmin/SuperadminLayout.vue";

const route = useRoute();
const router = useRouter();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const gyms = ref([]);
const users = ref([]);
const search = ref("");

const { loading, error, load, retry } = useLoader(async () => {
  const [gymList, userList] = await Promise.all([api.get("/superadmin/gyms"), api.get("/superadmin/users")]);
  gyms.value = gymList.data;
  users.value = userList.data;
});

const visibleGyms = computed(() =>
  gyms.value.filter((gym) => matchesSearch(search.value, gym.name, gym.admin?.name, gym.admin?.email)),
);
const staffOf = (gym) => users.value.filter((user) => user.gym_id === gym?.id && user.role !== "client");

// El resumen enlaza aquí con ?new=1 o ?edit=<id>
const openFromQuery = () => {
  const { new: isNew, edit } = route.query;
  const gym = gyms.value.find((item) => item.id === edit);
  if (isNew || gym) openDialog("form", gym);
  if (isNew || edit) router.replace({ query: {} });
};
onMounted(async () => {
  await load();
  if (!error.value) openFromQuery();
});

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
</script>

<template>
  <SuperadminLayout>
    <div class="ui-page">
      <SectionHeader title="Gimnasios" subtitle="Cada gimnasio tiene su propio administrador.">
        <button type="button" class="ui-btn ui-btn--small" @click="openDialog('form')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo gimnasio</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="ui-toolbar">
          <SearchInput v-model="search" label="Buscar gimnasio o administrador" />
          <p class="ui-sub" role="status">{{ pluralize(visibleGyms.length, "gimnasio", "gimnasios") }}</p>
        </div>
        <table v-if="visibleGyms.length" class="ui-table">
          <thead>
            <tr>
              <th scope="col">Gimnasio</th><th scope="col">Administrador</th><th scope="col">Estado</th>
              <th scope="col"><span class="visually-hidden">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="gym in visibleGyms" :key="gym.id">
              <th scope="row">
                <p class="gym-name">{{ gym.name }}</p>
                <p class="ui-hint">Creado el {{ formatFullDate(gym.created_at) }}</p>
              </th>
              <td data-label="Administrador">
                <PersonLabel v-if="gym.admin" :name="gym.admin.name" :subtitle="gym.admin.email" />
                <span v-else class="ui-sub">Sin administrador</span>
              </td>
              <td data-label="Estado"><ActivePill :active="gym.is_active" /></td>
              <td>
                <div class="ui-table__actions">
                  <button type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Editar ${gym.name}`" @click="openDialog('form', gym)">Editar</button>
                  <button type="button" class="ui-icon-btn ui-danger-text" :aria-label="`Eliminar ${gym.name}`" @click="openDialog('delete', gym)"><AppIcon name="trash" :size="20" /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="ui-card ui-sub">{{ search ? "Ningún gimnasio coincide con la búsqueda." : "Aún no hay gimnasios." }}</p>
      </LoadState>
    </div>

    <GymFormDialog v-if="dialog === 'form'" :gym="dialogItem" :staff="staffOf(dialogItem)" @saved="onSaved" @delete="openDialog('delete', dialogItem)" @close="closeDialog" />
    <DeleteGymDialog v-if="dialog === 'delete'" :gym="dialogItem" @saved="onSaved" @close="closeDialog" />
  </SuperadminLayout>
</template>

<style scoped>
.gym-name { font-size: 16px; font-weight: 600; }
</style>

<script setup>
import { onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatFullDate } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatusPill from "../../components/shared/StatusPill.vue";
import ActivePill from "../../components/superadmin/ActivePill.vue";
import SuperadminFormDialog from "../../components/superadmin/SuperadminFormDialog.vue";
import SuperadminLayout from "../../components/superadmin/SuperadminLayout.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const superadmins = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  superadmins.value = (await api.get("/superadmin/superadmins")).data;
});
onMounted(load);

const isMe = (person) => person.id === auth.user.id;

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const removeAccess = async () => {
  await api.delete(`/superadmin/superadmins/${dialogItem.value.id}`);
  onSaved("Acceso retirado");
};
</script>

<template>
  <SuperadminLayout>
    <div class="ui-page">
      <SectionHeader title="Superadmins" subtitle="Personas con acceso total a todos los gimnasios.">
        <button type="button" class="ui-btn ui-btn--small" @click="openDialog('form')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Agregar superadmin</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="ui-block">
          <table class="ui-table">
            <thead>
              <tr>
                <th scope="col">Superadmin</th><th scope="col">Agregado</th><th scope="col">Estado</th>
                <th scope="col"><span class="visually-hidden">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="person in superadmins" :key="person.id">
                <th scope="row">
                  <PersonLabel :name="person.name" :subtitle="person.email" tone="dark">
                    <StatusPill v-if="isMe(person)" class="me" label="Tú" tone="brand" :dot="false" />
                  </PersonLabel>
                </th>
                <td data-label="Agregado">{{ formatFullDate(person.created_at) }}</td>
                <td data-label="Estado"><ActivePill :active="person.is_active" /></td>
                <td>
                  <div class="ui-table__actions">
                    <button
                      type="button"
                      class="ui-btn ui-btn--light ui-btn--small"
                      :disabled="isMe(person)"
                      :aria-label="`Quitar acceso a ${person.name}`"
                      :aria-describedby="isMe(person) ? 'own-access-note' : undefined"
                      @click="openDialog('remove', person)"
                    >
                      Quitar acceso
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <p id="own-access-note" class="ui-hint">No puedes quitarte el acceso a ti mismo. Otro superadmin tendría que hacerlo.</p>
        </div>

        <section v-if="superadmins.length === 1" class="ui-card alone">
          <span class="alone__icon"><AppIcon name="warning" :size="22" /></span>
          <div>
            <h2 class="ui-row__title">Solo hay un superadmin</h2>
            <p class="ui-sub">Agrega al menos uno más para no quedarte sin acceso si pierdes esta cuenta.</p>
          </div>
        </section>
      </LoadState>
    </div>

    <SuperadminFormDialog v-if="dialog === 'form'" @saved="onSaved" @close="closeDialog" />
    <ConfirmDialog
      v-if="dialog === 'remove'"
      :title="`¿Quitar el acceso a ${dialogItem.name}?`"
      message="Se borrará su cuenta de superadmin y no podrá volver a entrar. Esta acción no se puede deshacer."
      confirm-label="Quitar acceso"
      :action="removeAccess"
      @close="closeDialog"
    />
  </SuperadminLayout>
</template>

<style scoped>
.me { min-height: 22px; margin-left: 0; font-size: 12px; }
.alone { display: flex; align-items: flex-start; gap: 14px; max-width: 520px; }
.alone__icon { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--color-warn-bg); color: var(--color-warn-text); }
</style>

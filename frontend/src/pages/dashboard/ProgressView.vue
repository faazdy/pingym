<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { pluralize } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import ClientProgress from "../../components/staff/ClientProgress.vue";
import ProgressFormDialog from "../../components/staff/ProgressFormDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, openDialog, closeDialog } = useDialog();
const clients = ref([]);
const exercises = ref([]);
const selectedId = ref(null);
const version = ref(0); // cambia al registrar, para volver a cargar el detalle

const { loading, error, load, retry } = useLoader(async () => {
  const [clientList, exerciseList] = await Promise.all([api.get(`/clients/${auth.user.gym_id}`), api.get("/exercises")]);
  clients.value = clientList.data.sort((one, other) => other.progress_count - one.progress_count || one.name.localeCompare(other.name));
  exercises.value = exerciseList.data;
  selectedId.value ??= clients.value[0]?.id ?? null;
});
onMounted(load);

const selected = computed(() => clients.value.find((client) => client.id === selectedId.value));

const onSaved = (clientId) => {
  closeDialog();
  showToast("Progreso registrado");
  selectedId.value = clientId;
  version.value++;
  load();
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Progreso" subtitle="Elige un cliente para ver cómo va.">
        <button type="button" class="ui-btn ui-btn--small" :disabled="!clients.length" @click="openDialog('record')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Registrar progreso</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div v-if="selected" class="layout">
          <div class="ui-field only-mobile">
            <label for="progress-client">Cliente</label>
            <select id="progress-client" v-model="selectedId" class="ui-input">
              <option v-for="client in clients" :key="client.id" :value="client.id">{{ client.name }} · {{ pluralize(client.progress_count, "registro", "registros") }}</option>
            </select>
          </div>
          <div class="people only-desktop" role="group" aria-label="Clientes">
            <button v-for="client in clients" :key="client.id" type="button" class="people__item" :aria-pressed="client.id === selectedId" @click="selectedId = client.id">
              <PersonLabel :name="client.name" :subtitle="client.progress_count ? pluralize(client.progress_count, 'registro', 'registros') : 'Sin registros'" />
            </button>
          </div>
          <ClientProgress :key="`${selectedId}-${version}`" :client="selected" class="detail" @record="openDialog('record')" />
        </div>
        <p v-else class="ui-card ui-sub">Aún no hay clientes en el gimnasio.</p>
      </LoadState>
    </div>

    <ProgressFormDialog v-if="dialog === 'record'" :clients="clients" :exercises="exercises" :initial-client-id="selectedId" @saved="onSaved" @close="closeDialog" />
  </StaffLayout>
</template>

<style scoped>
.layout { display: flex; flex-direction: column; gap: 20px; }
.layout .ui-input { background: var(--color-surface); }
.people { display: flex; flex-direction: column; gap: 2px; max-height: 70dvh; padding: 8px; border-radius: 16px; background: var(--color-surface); overflow-y: auto; }
.people__item { flex: none; min-height: 56px; padding: 8px 10px; border: 0; border-radius: 10px; background: none; color: var(--color-text); font-family: var(--font-sans); cursor: pointer; }
.people__item:hover { background: var(--color-bg); }
.people__item[aria-pressed="true"] { background: var(--color-text); color: #fff; }
.people__item[aria-pressed="true"] :deep(.person__avatar) { background: var(--color-secondary); color: #111; }
.people__item[aria-pressed="true"] :deep(.ui-hint) { color: var(--color-dark-sub); }
@media (min-width: 900px) {
  .layout { display: grid; grid-template-columns: minmax(220px, 1fr) minmax(0, 3fr); align-items: start; }
}
</style>

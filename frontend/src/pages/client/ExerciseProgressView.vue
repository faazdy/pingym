<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatResult, formatWeekdayDate } from "../../utils/format";
import { summarizeRecords } from "../../utils/progress";
import AppDialog from "../../components/client/AppDialog.vue";
import AppIcon from "../../components/client/AppIcon.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import ConfirmDialog from "../../components/client/ConfirmDialog.vue";
import LoadState from "../../components/client/LoadState.vue";
import PageHeader from "../../components/client/PageHeader.vue";
import ProgressChart from "../../components/client/ProgressChart.vue";
import ProgressForm from "../../components/client/ProgressForm.vue";

const props = defineProps({ exercise_id: { type: String, required: true } });

const auth = useAuthStore();
const { showToast } = useToast();
const records = ref([]);
const exercise = ref(null);
const openDialog = ref(null); // "record" | "delete"
const selected = ref(null); // Registro que se corrige o borra; null al crear
const close = () => (openDialog.value = null);

const { loading, error, load, retry } = useLoader(async () => {
  const [progress, catalog] = await Promise.all([
    api.get(`/progress/client/${auth.user.client_profile_id}`, { params: { exercise_id: props.exercise_id } }),
    api.get("/exercises"),
  ]);
  records.value = progress.data;
  exercise.value = catalog.data.find((item) => item.id === props.exercise_id);
});
onMounted(load);

const summary = computed(() => (records.value.length ? summarizeRecords(records.value) : null));
const title = computed(() => exercise.value?.name ?? summary.value?.name ?? "Ejercicio");
const formValues = computed(() => selected.value ?? records.value[0]);

const open = (dialog, record = null) => {
  selected.value = record;
  openDialog.value = dialog;
};
const onSaved = () => {
  close();
  load();
};
const deleteSelected = async () => {
  await api.delete(`/progress/${selected.value.id}`);
  showToast("Registro borrado");
  await load();
};
</script>

<template>
  <ClientLayout>
    <div class="page">
      <PageHeader :title="title" :subtitle="exercise?.muscle_group ?? ''" :back="{ to: '/progress', label: 'Progreso' }">
        <button type="button" class="client-btn only-desktop" @click="open('record')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Registrar</button>
      </PageHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <section v-if="summary?.measured.length > 1" class="client-card">
          <ProgressChart :records="summary.measured" :metric="summary.metric" />
        </section>

        <button type="button" class="client-btn only-mobile" @click="open('record')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Registrar</button>

        <section v-if="records.length" class="client-section">
          <h2 class="client-label">Todos los registros</h2>
          <ul class="client-list">
            <li v-for="record in records" :key="record.id" class="client-row record">
              <span class="client-row__text">
                <span class="client-row__title">{{ formatResult(record) }}</span>
                <span class="client-sub">{{ formatWeekdayDate(record.created_at) }}</span>
              </span>
              <button type="button" class="client-icon-btn" :aria-label="`Corregir ${formatResult(record)}, ${formatWeekdayDate(record.created_at)}`" @click="open('record', record)"><AppIcon name="edit" :size="20" /></button>
              <button type="button" class="client-icon-btn record__delete" :aria-label="`Borrar ${formatResult(record)}, ${formatWeekdayDate(record.created_at)}`" @click="open('delete', record)"><AppIcon name="trash" :size="20" /></button>
            </li>
          </ul>
        </section>
        <p v-else class="client-card client-sub">Aún no has registrado este ejercicio.</p>
      </LoadState>
    </div>

    <AppDialog v-if="openDialog === 'record'" :title="selected ? 'Corregir registro' : `Registrar ${title}`" @close="close">
      <ProgressForm :exercise-id="exercise_id" :record-id="selected?.id" :weight="formValues?.weight" :reps="formValues?.reps" @saved="onSaved" @cancel="close" />
    </AppDialog>
    <ConfirmDialog
      v-if="openDialog === 'delete'"
      title="¿Borrar este registro?"
      :message="`${formatResult(selected)}, ${formatWeekdayDate(selected.created_at)}. No se puede recuperar.`"
      confirm-label="Borrar registro"
      :action="deleteSelected"
      @close="close"
    />
  </ClientLayout>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 20px; max-width: 820px; }
.record { padding-right: 8px; gap: 4px; }
.record__delete { color: var(--color-error); }
</style>

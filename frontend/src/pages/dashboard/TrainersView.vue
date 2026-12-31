<script setup>
import { onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useDialog } from "../../composables/useDialog";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { formatFullDate, pluralize } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import ConfirmDialog from "../../components/shared/ConfirmDialog.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";
import TrainerFormDialog from "../../components/staff/TrainerFormDialog.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const trainers = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  const [trainerList, routineList] = await Promise.all([api.get("/trainers"), api.get(`/routines/gym/${auth.user.gym_id}`)]);
  trainers.value = trainerList.data.map((trainer) => ({
    ...trainer,
    routines: routineList.data.filter((routine) => routine.trainer_id === trainer.id),
  }));
});
onMounted(load);

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const deleteTrainer = async () => {
  await api.delete(`/trainers/${dialogItem.value.id}`);
  onSaved("Entrenador eliminado");
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Entrenadores" :subtitle="loading ? '' : `${pluralize(trainers.length, 'persona', 'personas')} en tu equipo.`">
        <button type="button" class="ui-btn ui-btn--small" @click="openDialog('form')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo entrenador</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <table v-if="trainers.length" class="ui-table">
          <thead>
            <tr>
              <th scope="col">Entrenador</th><th scope="col">Rutinas</th><th scope="col">En el equipo desde</th>
              <th scope="col"><span class="visually-hidden">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="trainer in trainers" :key="trainer.id">
              <th scope="row"><PersonLabel :name="trainer.name" :subtitle="trainer.email" tone="info" /></th>
              <td data-label="Rutinas">
                <div v-if="trainer.routines.length">
                  <p>{{ trainer.routines.map((routine) => routine.name).join(", ") }}</p>
                  <p class="ui-hint">{{ pluralize(trainer.routines.length, "rutina creada", "rutinas creadas") }}</p>
                </div>
                <span v-else class="ui-sub">Sin rutinas</span>
              </td>
              <td data-label="En el equipo desde">{{ formatFullDate(trainer.created_at) }}</td>
              <td>
                <div class="ui-table__actions">
                  <button type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Editar a ${trainer.name}`" @click="openDialog('form', trainer)">Editar</button>
                  <button type="button" class="ui-icon-btn ui-danger-text" :aria-label="`Eliminar a ${trainer.name}`" @click="openDialog('delete', trainer)"><AppIcon name="trash" :size="20" /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="ui-card ui-sub">Aún no hay entrenadores en tu equipo.</p>

        <section class="ui-card">
          <h2 class="ui-row__title">Qué ve un entrenador</h2>
          <p class="ui-sub">Clientes, asistencia, rutinas, progreso y noticias. No puede cambiar clientes, planes, casilleros ni el equipo.</p>
        </section>
      </LoadState>
    </div>

    <TrainerFormDialog v-if="dialog === 'form'" :trainer="dialogItem" @saved="onSaved" @close="closeDialog" />
    <ConfirmDialog
      v-if="dialog === 'delete'"
      :title="`¿Eliminar a ${dialogItem.name}?`"
      message="Se borrará su cuenta y no podrá volver a entrar. Esta acción no se puede deshacer."
      confirm-label="Eliminar entrenador"
      :action="deleteTrainer"
      @close="closeDialog"
    />
  </StaffLayout>
</template>

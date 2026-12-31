<script setup>
import { onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import api from "../../services/api";
import { useLoader } from "../../composables/useLoader";
import { formatFullDate } from "../../utils/format";
import AppIcon from "../../components/shared/AppIcon.vue";
import LoadState from "../../components/shared/LoadState.vue";
import PersonLabel from "../../components/shared/PersonLabel.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StatCard from "../../components/shared/StatCard.vue";
import ActivePill from "../../components/superadmin/ActivePill.vue";
import SuperadminLayout from "../../components/superadmin/SuperadminLayout.vue";

const LATEST_GYMS = 6;

const stats = ref(null);
const gyms = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  const [statsResponse, gymsResponse] = await Promise.all([api.get("/superadmin/stats"), api.get("/superadmin/gyms")]);
  stats.value = statsResponse.data;
  gyms.value = gymsResponse.data.slice(0, LATEST_GYMS);
});
onMounted(load);
</script>

<template>
  <SuperadminLayout>
    <div class="ui-page">
      <SectionHeader title="Resumen" subtitle="Toda la plataforma Pingym de un vistazo.">
        <RouterLink to="/superadmin/gyms?new=1" class="ui-btn ui-btn--small"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nuevo gimnasio</RouterLink>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="stats">
          <StatCard to="/superadmin/gyms" icon="building" label="Gimnasios activos" :value="stats.active_gyms" />
          <StatCard to="/superadmin/users" icon="people" label="Usuarios en total" :value="stats.users" />
          <StatCard icon="user" label="Clientes" :value="stats.clients" />
          <StatCard icon="dumbbell" label="Rutinas creadas" :value="stats.routines" />
        </div>

        <section class="ui-block">
          <div class="ui-toolbar">
            <h2 class="ui-heading">Gimnasios</h2>
            <RouterLink to="/superadmin/gyms" class="see-all">Ver todos</RouterLink>
          </div>
          <ul v-if="gyms.length" class="gyms">
            <li v-for="gym in gyms" :key="gym.id" class="ui-card gym">
              <div class="gym__header">
                <div>
                  <h3 class="gym__name">{{ gym.name }}</h3>
                  <p class="ui-hint">Creado el {{ formatFullDate(gym.created_at) }}</p>
                </div>
                <ActivePill :active="gym.is_active" />
              </div>
              <div class="gym__footer">
                <PersonLabel v-if="gym.admin" :name="gym.admin.name" :subtitle="`Admin · ${gym.admin.email}`" />
                <span v-else class="ui-sub">Sin administrador</span>
                <RouterLink :to="`/superadmin/gyms?edit=${gym.id}`" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Gestionar ${gym.name}`">Gestionar</RouterLink>
              </div>
            </li>
          </ul>
          <p v-else class="ui-card ui-sub">Aún no hay gimnasios.</p>
        </section>
      </LoadState>
    </div>
  </SuperadminLayout>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; }
.see-all { display: inline-flex; align-items: center; min-height: 44px; color: var(--color-text); }
.gyms { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 16px; list-style: none; }
.gym { display: flex; flex-direction: column; gap: 14px; }
.gym__header, .gym__footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.gym__header { align-items: flex-start; }
.gym__footer { padding-top: 14px; border-top: 1px solid var(--color-divider); }
.gym__name { font-size: 19px; line-height: 1.3; font-weight: 600; overflow-wrap: anywhere; }
</style>

<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { getVisitDays } from "../../utils/attendance";
import { firstName, formatCalendarDate, formatLongDate, formatResult, formatShortDate, pluralize } from "../../utils/format";
import { describeRoutine, isOwnRoutine } from "../../utils/routines";
import AppIcon from "../../components/client/AppIcon.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import LoadState from "../../components/client/LoadState.vue";
import MembershipCard from "../../components/client/MembershipCard.vue";
import SummaryTile from "../../components/client/SummaryTile.vue";
import penguins from "../../assets/images/content/penguins.png";

const auth = useAuthStore();
const today = new Date();
const routines = ref([]);
const memberships = ref([]);
const locker = ref(null);
const attendance = ref([]);
const posts = ref([]);
const progress = ref([]);

const get = async (path) => (await api.get(path)).data;

const { loading, error, load, retry } = useLoader(async () => {
  const profileId = auth.user.client_profile_id;
  if (auth.hasGym) {
    [routines.value, memberships.value, locker.value, attendance.value, posts.value] = await Promise.all([
      get("/routines/my"),
      get(`/memberships/client/${profileId}`),
      get("/lockers/my"),
      get("/attendance/my"),
      get(`/posts/gym/${auth.user.gym_id}`),
    ]);
  } else {
    [routines.value, progress.value] = await Promise.all([get("/routines/my"), get(`/progress/client/${profileId}`)]);
  }
});
onMounted(load);

const activeMembership = computed(() => memberships.value.find((item) => item.status === "active"));
// No hay calendario de rutinas: se muestra la última asignada y, si no hay, la última propia
const mainRoutine = computed(
  () => routines.value.find((routine) => !isOwnRoutine(routine, auth.user)) ?? routines.value[0],
);
const visitCount = computed(() => getVisitDays(attendance.value, today.getFullYear(), today.getMonth()).size);
const monthName = today.toLocaleDateString("es-ES", { month: "long" });
const latestPost = computed(() => posts.value[0]);
const latestRecord = computed(() => progress.value[0]);
</script>

<template>
  <ClientLayout>
    <header class="header">
      <p class="header__context">
        <span class="only-mobile">{{ auth.user?.gym_name || "Pingym" }}</span>
        <span class="only-desktop">{{ formatLongDate(today) }}</span>
      </p>
      <h1 class="client-title">Hola, {{ firstName(auth.user?.name) }}</h1>
    </header>

    <LoadState :loading="loading" :error="error" @retry="retry">
      <div class="home">
        <div class="home__main">
          <MembershipCard v-if="auth.hasGym" :membership="activeMembership" />

          <section class="client-card routine">
            <div class="routine__text">
              <h2 class="routine__label">Tu rutina de hoy</h2>
              <template v-if="mainRoutine">
                <p class="routine__name">{{ mainRoutine.name }}</p>
                <p class="client-sub">{{ describeRoutine(mainRoutine, auth.user) }}</p>
              </template>
              <template v-else>
                <p class="routine__name">Aún no tienes rutinas</p>
                <p class="client-sub">Crea la primera y agrega ejercicios del catálogo.</p>
              </template>
            </div>
            <img :src="penguins" alt="" />
            <RouterLink class="client-btn" :to="mainRoutine ? `/routines/${mainRoutine.id}` : '/routines'">
              {{ mainRoutine ? "Ver rutina" : "Crear rutina" }}
            </RouterLink>
          </section>
        </div>

        <div class="home__tiles">
          <template v-if="auth.hasGym">
            <SummaryTile
              to="/my-gym"
              icon="locker"
              :title="locker ? `Casillero #${locker.locker_number}` : 'Sin casillero'"
              :subtitle="locker?.assigned_at ? `Desde el ${formatCalendarDate(locker.assigned_at)}` : 'Pídelo en recepción'"
            />
            <SummaryTile to="/my-gym" icon="calendar" :title="pluralize(visitCount, 'visita', 'visitas')" :subtitle="`En ${monthName}`" />
          </template>
          <template v-else>
            <SummaryTile to="/exercises" icon="catalog" title="Ejercicios" subtitle="Explora el catálogo" />
            <SummaryTile
              to="/progress"
              icon="trend"
              :title="latestRecord ? formatResult(latestRecord) : 'Sin registros'"
              :subtitle="latestRecord ? latestRecord.exercise_name : 'Registra tu primer peso'"
            />
          </template>
        </div>

        <section v-if="latestPost" class="news">
          <div class="news__header">
            <h2 class="client-heading">Novedades</h2>
            <RouterLink to="/my-gym">Ver todas</RouterLink>
          </div>
          <RouterLink to="/my-gym" class="client-row news__post">
            <div class="client-row__text">
              <span class="client-row__title">{{ latestPost.title }}</span>
              <span class="news__meta">{{ [firstName(latestPost.author_name), formatShortDate(latestPost.created_at)].filter(Boolean).join(" · ") }}</span>
            </div>
            <AppIcon name="chevronRight" :size="16" :stroke-width="2.2" class="news__chevron" />
          </RouterLink>
        </section>
      </div>
    </LoadState>
  </ClientLayout>
</template>

<style scoped>
.header { display: flex; flex-direction: column; gap: 2px; margin-bottom: 20px; padding-right: 56px; }
.header__context { font-size: 13px; font-weight: 500; color: var(--color-text-sub); }

.home, .home__main { display: flex; flex-direction: column; gap: 20px; }
.home__tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }

.routine { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 16px 12px; }
.routine__text { display: flex; flex-direction: column; gap: 4px; }
.routine__label { font-size: 15px; font-weight: 500; color: var(--color-text-sub); }
.routine__name { font-size: 22px; line-height: 27px; font-weight: 700; letter-spacing: -0.02em; overflow-wrap: anywhere; }
.routine img { width: 88px; }
.routine .client-btn { grid-column: 1 / -1; }

.news__header { display: flex; align-items: baseline; justify-content: space-between; }
.news__header a { padding: 12px 0; font-size: 15px; font-weight: 500; color: var(--color-text); }
.news__post { border-radius: 18px; background: var(--color-surface); }
.news__meta { font-size: 13px; color: var(--color-text-sub); }
.news__chevron { color: var(--color-icon-muted); }

@media (min-width: 900px) {
  .header { margin-bottom: 28px; padding-right: 0; }
  .header__context { font-size: 15px; }
  .home__main { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); }
  .home__tiles { gap: 20px; }
  .routine { grid-template-rows: 1fr auto; padding: 24px; }
  .routine__name { font-size: 28px; line-height: 34px; }
  .routine img { grid-row: 1 / 3; grid-column: 2; width: 132px; }
  .routine .client-btn { grid-column: 1; justify-self: start; }
}
</style>

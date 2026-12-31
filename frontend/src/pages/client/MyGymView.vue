<script setup>
import { onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { firstName, formatCalendarDate, formatShortDate } from "../../utils/format";
import AppIcon from "../../components/client/AppIcon.vue";
import AttendanceCalendar from "../../components/client/AttendanceCalendar.vue";
import ClientLayout from "../../components/client/ClientLayout.vue";
import LoadState from "../../components/client/LoadState.vue";
import PageHeader from "../../components/client/PageHeader.vue";

const auth = useAuthStore();
const attendance = ref([]);
const locker = ref(null);
const posts = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  const [visits, assignedLocker, news] = await Promise.all([
    api.get("/attendance/my"),
    api.get("/lockers/my"),
    api.get(`/posts/gym/${auth.user.gym_id}`),
  ]);
  attendance.value = visits.data;
  locker.value = assignedLocker.data;
  posts.value = news.data;
});
onMounted(load);
</script>

<template>
  <ClientLayout>
    <div class="page">
      <PageHeader title="Mi gym" :subtitle="auth.user?.gym_name ?? ''" />

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="columns">
          <section class="client-section">
            <h2 class="client-label">Asistencia</h2>
            <AttendanceCalendar :attendance="attendance" />
          </section>

          <div class="columns__side">
            <section class="client-section">
              <h2 class="client-label">Casillero</h2>
              <div class="client-list">
                <div class="client-row">
                  <span class="client-tile"><AppIcon name="locker" /></span>
                  <div class="client-row__text">
                    <span class="client-row__title">{{ locker ? `Casillero #${locker.locker_number}` : "Sin casillero" }}</span>
                    <span class="client-sub">
                      <template v-if="!locker">Pídelo en la recepción de tu gimnasio</template>
                      <template v-else-if="locker.assigned_at">Asignado desde el {{ formatCalendarDate(locker.assigned_at) }}</template>
                      <template v-else>Asignado</template>
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section class="client-section">
              <h2 class="client-label">Novedades</h2>
              <div v-if="posts.length" class="client-list">
                <article v-for="post in posts" :key="post.id" class="post">
                  <img v-if="post.image" :src="post.image" alt="" loading="lazy" />
                  <h3>{{ post.title }}</h3>
                  <p v-if="post.content" class="post__content">{{ post.content }}</p>
                  <p class="post__meta">{{ [firstName(post.author_name), formatShortDate(post.created_at)].filter(Boolean).join(" · ") }}</p>
                </article>
              </div>
              <p v-else class="client-card client-sub">Tu gimnasio aún no ha publicado novedades.</p>
            </section>
          </div>
        </div>
      </LoadState>
    </div>
  </ClientLayout>
</template>

<style scoped>
.page, .columns, .columns__side { display: flex; flex-direction: column; gap: 20px; }
.page { max-width: 1040px; }
.post { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; overflow-wrap: anywhere; }
.post img { width: 100%; max-height: 220px; margin-bottom: 8px; border-radius: 10px; object-fit: cover; }
.post h3 { font-size: 17px; font-weight: 600; }
.post__content { font-size: 15px; line-height: 20px; color: var(--color-text-body); white-space: pre-line; }
.post__meta { font-size: 13px; color: var(--color-text-sub); }

@media (min-width: 900px) {
  .columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 28px; }
}
</style>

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
import PostFormDialog from "../../components/staff/PostFormDialog.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const ROLES = { admin: "Administración", trainer: "Entrenamiento" };

const auth = useAuthStore();
const { showToast } = useToast();
const { dialog, dialogItem, openDialog, closeDialog } = useDialog();
const posts = ref([]);

const { loading, error, load, retry } = useLoader(async () => {
  posts.value = (await api.get(`/posts/gym/${auth.user.gym_id}`)).data;
});
onMounted(load);

const canEdit = (post) => auth.isAdmin || post.author_id === auth.user.id;
const describe = (post) => [ROLES[post.author_role], formatFullDate(post.created_at)].filter(Boolean).join(" · ");

const onSaved = (message) => {
  closeDialog();
  showToast(message);
  load();
};
const deletePost = async () => {
  await api.delete(`/posts/${dialogItem.value.id}`);
  onSaved("Noticia eliminada");
};
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader title="Noticias" subtitle="Lo que publiques aquí les llega a tus clientes en la app.">
        <button type="button" class="ui-btn ui-btn--small" @click="openDialog('form')"><AppIcon name="plus" :size="18" :stroke-width="2.2" />Nueva noticia</button>
      </SectionHeader>

      <LoadState :loading="loading" :error="error" @retry="retry">
        <article v-for="post in posts" :key="post.id" class="ui-card post">
          <header class="post__header">
            <PersonLabel :name="post.author_name ?? 'Gimnasio'" :subtitle="describe(post)" tone="dark" />
            <div v-if="canEdit(post)" class="ui-actions">
              <button type="button" class="ui-btn ui-btn--light ui-btn--small" :aria-label="`Editar ${post.title}`" @click="openDialog('form', post)">Editar</button>
              <button type="button" class="ui-icon-btn ui-danger-text" :aria-label="`Eliminar ${post.title}`" @click="openDialog('delete', post)"><AppIcon name="trash" :size="20" /></button>
            </div>
          </header>
          <img v-if="post.image" :src="post.image" alt="" class="post__image" loading="lazy" />
          <h2 class="ui-heading">{{ post.title }}</h2>
          <p v-if="post.content" class="post__content">{{ post.content }}</p>
        </article>
        <p v-if="!posts.length" class="ui-card ui-sub">Aún no hay noticias. Publica la primera.</p>
      </LoadState>
    </div>

    <PostFormDialog v-if="dialog === 'form'" :post="dialogItem" @saved="onSaved" @close="closeDialog" />
    <ConfirmDialog v-if="dialog === 'delete'" :title="`¿Eliminar «${dialogItem.title}»?`" message="Dejará de verse en la app de tus clientes." confirm-label="Eliminar noticia" :action="deletePost" @close="closeDialog" />
  </StaffLayout>
</template>

<style scoped>
.post { display: flex; flex-direction: column; gap: 12px; max-width: 720px; overflow-wrap: anywhere; }
.post__header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.post__image { width: 100%; max-height: 320px; border-radius: 14px; object-fit: cover; }
.post__content { white-space: pre-line; color: var(--color-text-body); }
</style>

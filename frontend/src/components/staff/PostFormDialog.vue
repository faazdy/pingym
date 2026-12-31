<script setup>
import { ref } from "vue";
import api from "../../services/api";
import FormDialog from "../shared/FormDialog.vue";
import FormField from "../shared/FormField.vue";

// Con `post` se edita; sin él se publica una nueva
const props = defineProps({ post: { type: Object, default: null } });
const emit = defineEmits(["saved", "close"]);

const form = ref({ title: props.post?.title ?? "", content: props.post?.content ?? "", image: props.post?.image ?? "" });

const save = async () => {
  if (props.post) await api.put(`/posts/${props.post.id}`, form.value);
  else await api.post("/posts", form.value);
  emit("saved", props.post ? "Noticia actualizada" : "Noticia publicada");
};
</script>

<template>
  <FormDialog :title="post ? 'Editar noticia' : 'Nueva noticia'" subtitle="La verán todos tus clientes en la app." :submit-label="post ? 'Guardar cambios' : 'Publicar'" :save="save" @close="emit('close')">
    <FormField v-model.trim="form.title" label="Título" placeholder="Ej.: Horario de fin de año" required />
    <div class="ui-field">
      <label for="post-content">Mensaje</label>
      <textarea id="post-content" v-model.trim="form.content" class="ui-input" rows="5" />
    </div>
    <FormField v-model.trim="form.image" label="Enlace de una imagen (opcional)" type="url" placeholder="https://…" />
  </FormDialog>
</template>

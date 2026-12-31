<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import api from "../services/api";
import { getApiMessage } from "../utils/apiError";
import AuthLayout from "../components/client/AuthLayout.vue";
import PasswordInput from "../components/client/PasswordInput.vue";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const gymId = route.query.gym_id;
const gymFromQr = ref(null);
const form = ref({ name: "", email: "", password: "" });
const error = ref("");
const success = ref("");
const loading = ref(false);

// Con un enlace de gym, no se registra a nadie hasta saber que el gym existe
const isWaitingForGym = computed(() => Boolean(gymId) && !gymFromQr.value);

onMounted(async () => {
  if (!gymId) return;
  try {
    const { data } = await api.get(`/auth/gym-info/${gymId}`);
    gymFromQr.value = data;
  } catch {
    error.value = "No se pudo cargar el gimnasio. Verifica el enlace o el código QR.";
  }
});

async function handleRegister() {
  error.value = "";
  success.value = "";
  loading.value = true;
  try {
    const payload = { ...form.value };
    if (gymFromQr.value) payload.gym = gymFromQr.value.id;
    await auth.register(payload);
    success.value = "Cuenta creada. Te llevamos a iniciar sesión…";
    setTimeout(() => router.push("/login"), 1200);
  } catch (err) {
    error.value = getApiMessage(err, "No pudimos crear la cuenta. Revisa tu conexión.");
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthLayout title="Crea tu cuenta">
    <template #intro>
      <template v-if="gymFromQr">Te registras en <strong>{{ gymFromQr.name }}</strong>.</template>
      <template v-else-if="!gymId">Entrena por tu cuenta: arma tus rutinas y sigue tu progreso.</template>
    </template>

    <form class="client-form" @submit.prevent="handleRegister">
      <div class="client-field">
        <label for="name">Nombre</label>
        <input id="name" v-model.trim="form.name" class="client-input" autocomplete="name" placeholder="Tu nombre" required />
      </div>
      <div class="client-field">
        <label for="email">Correo electrónico</label>
        <input id="email" v-model="form.email" class="client-input" type="email" autocomplete="email" autocapitalize="none" placeholder="tu@email.com" required />
      </div>
      <div class="client-field">
        <label for="password">Contraseña</label>
        <PasswordInput id="password" v-model="form.password" autocomplete="new-password" />
      </div>
      <p v-if="error" class="client-error" role="alert">{{ error }}</p>
      <p v-if="success" class="client-sub" role="status">{{ success }}</p>
      <button class="client-btn" type="submit" :disabled="loading || isWaitingForGym">{{ loading ? "Creando cuenta…" : "Crear cuenta" }}</button>
    </form>

    <template #footer>¿Ya tienes cuenta? <RouterLink to="/login">Inicia sesión</RouterLink></template>
  </AuthLayout>
</template>

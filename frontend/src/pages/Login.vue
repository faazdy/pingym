<script setup>
import { ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import { getApiMessage } from "../utils/apiError";
import AuthLayout from "../components/client/AuthLayout.vue";
import PasswordInput from "../components/client/PasswordInput.vue";

const auth = useAuthStore();
const router = useRouter();
const form = ref({ email: "", password: "" });
const error = ref("");
const loading = ref(false);

async function handleLogin() {
  error.value = "";
  loading.value = true;
  try {
    await auth.login(form.value.email, form.value.password);
    router.push(auth.user?.role === "superadmin" ? "/superadmin" : "/dashboard");
  } catch (err) {
    error.value = getApiMessage(err, "No pudimos iniciar sesión. Revisa tu conexión.");
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthLayout title="Bienvenido a Pingym">
    <template #intro>Inicia sesión para ver tu rutina y tu progreso.</template>

    <form class="client-form" @submit.prevent="handleLogin">
      <div class="client-field">
        <label for="email">Correo electrónico</label>
        <input id="email" v-model="form.email" class="client-input" type="email" autocomplete="email" autocapitalize="none" placeholder="tu@email.com" required />
      </div>
      <div class="client-field">
        <label for="password">Contraseña</label>
        <PasswordInput id="password" v-model="form.password" autocomplete="current-password" />
      </div>
      <p v-if="error" class="client-error" role="alert">{{ error }}</p>
      <button class="client-btn" type="submit" :disabled="loading">{{ loading ? "Ingresando…" : "Ingresar" }}</button>
    </form>

    <template #footer>¿No tienes cuenta? <RouterLink to="/register">Regístrate gratis</RouterLink></template>
  </AuthLayout>
</template>

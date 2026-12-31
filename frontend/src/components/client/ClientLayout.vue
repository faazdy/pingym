<script setup>
import { computed, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.store";
import { useToast } from "../../composables/useToast";
import AppDialog from "../shared/AppDialog.vue";
import AppIcon from "../shared/AppIcon.vue";
import BrandLogo from "../shared/BrandLogo.vue";

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { message } = useToast();
const showAccount = ref(false);

// `paths`: rutas que pertenecen a cada sección. `solid`: el icono se rellena al estar activa.
const sections = computed(() => {
  const routines = { to: "/routines", icon: "dumbbell", label: "Rutinas", paths: ["/routines"] };
  const items = [
    { to: "/dashboard", icon: "home", label: "Inicio", paths: ["/dashboard"], solid: true },
    routines,
    { to: "/progress", icon: "trend", label: "Progreso", paths: ["/progress"] },
  ];
  if (auth.hasGym) {
    routines.paths.push("/exercises");
    return [...items, { to: "/my-gym", icon: "building", label: "Mi gym", paths: ["/my-gym"], solid: true }];
  }
  return [...items, { to: "/exercises", icon: "catalog", label: "Ejercicios", paths: ["/exercises"] }];
});

const isActive = (section) => section.paths.some((path) => route.path.startsWith(path));
const userName = computed(() => auth.user?.name ?? "");
const initial = computed(() => userName.value.charAt(0).toUpperCase());
const subtitle = computed(() => auth.user?.gym_name || "Entrenamiento personal");

const logout = () => {
  auth.logout();
  router.push("/login");
};
</script>

<template>
  <div class="ui-theme shell">
    <aside class="sidebar">
      <div class="sidebar__brand">
        <BrandLogo :size="40" />
        <div>
          <p class="sidebar__name">Pingym</p>
          <p class="sidebar__sub">{{ subtitle }}</p>
        </div>
      </div>
      <nav class="sidebar__nav" aria-label="Secciones">
        <RouterLink
          v-for="section in sections"
          :key="section.to"
          :to="section.to"
          class="sidebar__link"
          :class="{ 'sidebar__link--active': isActive(section) }"
          :aria-current="isActive(section) ? 'page' : undefined"
        >
          <AppIcon :name="section.icon" :size="20" :fill="isActive(section) && section.solid ? 'var(--color-secondary)' : 'none'" />
          {{ section.label }}
        </RouterLink>
      </nav>
      <div class="sidebar__account">
        <span class="avatar" aria-hidden="true">{{ initial }}</span>
        <div class="sidebar__user">
          <p class="sidebar__user-name" :title="userName">{{ userName }}</p>
          <p class="sidebar__sub">Cliente</p>
        </div>
        <button type="button" class="ui-icon-btn" aria-label="Cerrar sesión" @click="logout">
          <AppIcon name="logout" :size="20" />
        </button>
      </div>
    </aside>

    <main class="content">
      <button type="button" class="avatar avatar--button only-mobile" aria-label="Mi cuenta" @click="showAccount = true">{{ initial }}</button>
      <slot />
    </main>

    <nav class="tabbar" aria-label="Secciones">
      <RouterLink
        v-for="section in sections"
        :key="section.to"
        :to="section.to"
        class="tabbar__link"
        :class="{ 'tabbar__link--active': isActive(section) }"
        :aria-current="isActive(section) ? 'page' : undefined"
      >
        <AppIcon
          :name="section.icon"
          :size="24"
          :stroke-width="isActive(section) ? 2.2 : 1.8"
          :fill="isActive(section) && section.solid ? 'var(--color-secondary)' : 'none'"
        />
        {{ section.label }}
      </RouterLink>
    </nav>

    <div class="toast-area" role="status"><p v-if="message" class="toast-message">{{ message }}</p></div>

    <AppDialog v-if="showAccount" title="Mi cuenta" @close="showAccount = false">
      <div>
        <p class="ui-row__title">{{ userName }}</p>
        <p class="ui-sub">{{ auth.user?.email }}</p>
      </div>
      <button type="button" class="ui-btn ui-btn--light" @click="logout">
        <AppIcon name="logout" :size="20" />Cerrar sesión
      </button>
    </AppDialog>
  </div>
</template>

<style scoped>
.shell { min-height: 100dvh; background: var(--color-bg); }
.sidebar { display: none; }

.content {
  position: relative;
  max-width: 640px;
  margin: 0 auto;
  padding: calc(24px + env(safe-area-inset-top)) 16px calc(112px + env(safe-area-inset-bottom));
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-text);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
}
.avatar--button {
  position: absolute;
  top: calc(24px + env(safe-area-inset-top));
  right: 16px;
  width: 44px;
  height: 44px;
  border: 0;
  font: 600 17px var(--font-sans);
  cursor: pointer;
}

.tabbar {
  position: fixed;
  inset: auto 0 0;
  z-index: 10;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
  border-top: 1px solid #dcdcd8;
  background: rgba(249, 249, 247, 0.92);
  backdrop-filter: blur(20px);
}
.tabbar__link {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 48px;
  color: var(--color-text-sub);
  font-size: 11px;
  font-weight: 500;
  text-decoration: none;
}
.tabbar__link--active { color: var(--color-text); font-weight: 600; }

/* En móvil sale arriba para no tapar los botones de los formularios */
.toast-area {
  position: fixed;
  inset: calc(16px + env(safe-area-inset-top)) 16px auto;
  z-index: 20;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.toast-message { padding: 12px 18px; border-radius: 14px; background: var(--color-text); color: #fff; font-size: 15px; font-weight: 500; }

@media (min-width: 900px) {
  .shell { display: grid; grid-template-columns: 240px minmax(0, 1fr); }
  .sidebar {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    gap: 28px;
    height: 100dvh;
    padding: 28px 16px 20px;
    border-right: 1px solid var(--color-border);
    background: var(--color-surface);
    overflow-y: auto;
  }
  .sidebar__brand { display: flex; align-items: center; gap: 12px; padding: 0 8px; }
  .sidebar__name { font-size: 18px; font-weight: 700; letter-spacing: -0.01em; }
  .sidebar__sub { font-size: 13px; color: var(--color-text-sub); }
  .sidebar__nav { display: flex; flex-direction: column; gap: 2px; }
  .sidebar__link {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    padding: 0 12px;
    border-radius: 10px;
    color: var(--color-text-body);
    font-size: 15px;
    font-weight: 500;
    text-decoration: none;
  }
  .sidebar__link:hover { background: var(--color-bg); }
  .sidebar__link--active, .sidebar__link--active:hover { background: var(--color-text); color: #fff; font-weight: 600; }
  .sidebar__account { display: flex; align-items: center; gap: 10px; margin-top: auto; padding: 12px 8px 0; border-top: 1px solid var(--color-border); }
  .sidebar__user { flex: 1; min-width: 0; }
  .sidebar__user-name { font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .content { width: 100%; max-width: 1152px; margin: 0; padding: 40px clamp(20px, 4vw, 56px) 56px; }
  .avatar--button, .tabbar { display: none; }
  .toast-area { inset: auto 0 32px 240px; }
}
</style>

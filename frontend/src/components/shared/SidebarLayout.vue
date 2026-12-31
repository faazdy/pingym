<script setup>
import { computed, ref, useId } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.store";
import { useToast } from "../../composables/useToast";
import { getInitials } from "../../utils/format";
import AppIcon from "./AppIcon.vue";
import BrandLogo from "./BrandLogo.vue";

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  // [{ name?, items: [{ to, icon, label }] }]
  groups: { type: Array, required: true },
  dark: { type: Boolean, default: false },
});

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { message } = useToast();

// En móvil el menú es un popover: se cierra solo al tocar fuera o con Escape
const menuId = useId();
const menu = ref(null);
const closeMenu = () => menu.value.matches(":popover-open") && menu.value.hidePopover();

const initials = computed(() => getInitials(auth.user?.name));
const isActive = (item) => (item.exact ? route.path === item.to : route.path.startsWith(item.to));

const logout = () => {
  auth.logout();
  router.push("/login");
};
</script>

<template>
  <div class="ui-theme shell" :class="{ 'shell--dark': dark }">
    <header class="topbar">
      <button type="button" class="ui-icon-btn" aria-label="Abrir menú" :popovertarget="menuId"><AppIcon name="menu" :stroke-width="2" /></button>
      <p class="brand__name">{{ title }}</p>
    </header>

    <aside :id="menuId" ref="menu" popover class="sidebar">
      <div class="brand">
        <BrandLogo :size="40" />
        <div class="brand__text">
          <p class="brand__name">{{ title }}</p>
          <p class="sidebar__sub">{{ subtitle }}</p>
        </div>
      </div>
      <nav aria-label="Secciones" class="sidebar__nav">
        <template v-for="group in groups" :key="group.name">
          <p v-if="group.name" class="sidebar__group">{{ group.name }}</p>
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="sidebar__link"
            :class="{ 'sidebar__link--active': isActive(item) }"
            :aria-current="isActive(item) ? 'page' : undefined"
            @click="closeMenu"
          >
            <AppIcon :name="item.icon" :size="20" :stroke-width="isActive(item) ? 2 : 1.8" />{{ item.label }}
          </RouterLink>
        </template>
      </nav>
      <div class="sidebar__account">
        <span class="sidebar__avatar" aria-hidden="true">{{ initials }}</span>
        <div class="brand__text">
          <p class="sidebar__user">{{ auth.user?.name }}</p>
          <p class="sidebar__sub" :title="auth.user?.email">{{ auth.user?.email }}</p>
        </div>
        <button type="button" class="ui-icon-btn" aria-label="Cerrar sesión" @click="logout"><AppIcon name="logout" :size="20" /></button>
      </div>
    </aside>

    <main class="content"><slot /></main>
    <div class="toast-area" role="status"><p v-if="message" class="toast-message">{{ message }}</p></div>
  </div>
</template>

<style scoped>
.shell {
  --sidebar-bg: var(--color-surface);
  --sidebar-text: var(--color-text);
  --sidebar-link: var(--color-text-body);
  --sidebar-sub: var(--color-text-sub);
  --sidebar-line: var(--color-border);
  --sidebar-hover: var(--color-bg);
  --sidebar-active-bg: var(--color-text);
  --sidebar-active-text: #fff;
  --sidebar-active-icon: var(--color-secondary);
  min-height: 100dvh;
  background: var(--color-bg);
}
.shell--dark {
  --sidebar-bg: #111;
  --sidebar-text: #fff;
  --sidebar-link: #d9d9d5;
  --sidebar-sub: #a8a8a3;
  --sidebar-line: #2f2f2d;
  --sidebar-hover: #2a2a28;
  --sidebar-active-bg: var(--color-secondary);
  --sidebar-active-text: #111;
  --sidebar-active-icon: #111;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: calc(6px + env(safe-area-inset-top)) 16px 6px 6px;
  border-bottom: 1px solid var(--sidebar-line);
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
}
.brand { display: flex; align-items: center; gap: 12px; padding: 0 8px; }
.brand__text { flex: 1; min-width: 0; }
.brand__name { font-weight: 700; letter-spacing: -0.01em; overflow-wrap: anywhere; }

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: min(280px, 85vw);
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 24px 16px 16px;
  border: 0;
  border-right: 1px solid var(--sidebar-line);
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
}
.sidebar:popover-open { display: flex; }
.sidebar::backdrop { background: rgba(17, 17, 17, 0.45); }
.sidebar__nav { display: flex; flex-direction: column; }
.sidebar__group { margin: 10px 0 2px; padding: 0 12px; font-size: 12px; font-weight: 600; color: var(--sidebar-sub); }
.sidebar__link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 10px;
  color: var(--sidebar-link);
  font-size: 15px;
  font-weight: 500;
  text-decoration: none;
}
.sidebar__link:hover { background: var(--sidebar-hover); }
.sidebar__link--active, .sidebar__link--active:hover { background: var(--sidebar-active-bg); color: var(--sidebar-active-text); font-weight: 600; }
.sidebar__link--active svg { color: var(--sidebar-active-icon); }
.sidebar__account { display: flex; align-items: center; gap: 10px; margin-top: auto; padding: 12px 8px 0; border-top: 1px solid var(--sidebar-line); }
.sidebar__avatar { display: flex; align-items: center; justify-content: center; flex: none; width: 36px; height: 36px; border-radius: 50%; background: var(--sidebar-active-bg); color: var(--sidebar-active-text); font-size: 13px; font-weight: 600; }
.sidebar__user { font-size: 15px; font-weight: 600; }
.sidebar__sub { font-size: 13px; color: var(--sidebar-sub); }
.sidebar__user, .sidebar__account .sidebar__sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.topbar .ui-icon-btn:hover, .sidebar .ui-icon-btn:hover { background: var(--sidebar-hover); }
.shell--dark .sidebar :focus-visible, .shell--dark .topbar :focus-visible { outline-color: var(--color-secondary); }

.content { min-width: 0; padding: 24px 16px calc(40px + env(safe-area-inset-bottom)); }

.toast-area { position: fixed; inset: calc(16px + env(safe-area-inset-top)) 16px auto; z-index: 20; display: flex; justify-content: center; pointer-events: none; }
.toast-message { padding: 12px 18px; border-radius: 14px; background: var(--color-text); color: #fff; font-size: 15px; font-weight: 500; }

@media (min-width: 900px) {
  .shell { display: grid; grid-template-columns: 256px minmax(0, 1fr); }
  .topbar { display: none; }
  .sidebar { position: sticky; top: 0; display: flex; width: auto; }
  .content { max-width: 1152px; width: 100%; padding: 40px clamp(20px, 4vw, 56px) 56px; }
  .toast-area { inset: auto 0 32px 256px; }
}

@media print {
  .shell { display: block; background: none; }
  .topbar, .sidebar, .toast-area { display: none; }
}
</style>

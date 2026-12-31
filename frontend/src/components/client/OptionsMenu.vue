<script setup>
import { onBeforeUnmount, ref, useId } from "vue";
import AppIcon from "./AppIcon.vue";

defineProps({
  label: { type: String, required: true },
  // [{ label, icon, danger?, action }]
  options: { type: Array, required: true },
});

const GAP = 4;
const menuId = useId();
const button = ref(null);
const menu = ref(null);
const isOpen = ref(false);

const close = () => menu.value?.hidePopover();

// El popover se dibuja sobre toda la página, así que se coloca a mano junto al botón
const onToggle = (event) => {
  isOpen.value = event.newState === "open";
  if (!isOpen.value) return window.removeEventListener("scroll", close, true);

  const anchor = button.value.getBoundingClientRect();
  const height = menu.value.offsetHeight;
  const fitsBelow = anchor.bottom + GAP + height < window.innerHeight;
  menu.value.style.top = `${fitsBelow ? anchor.bottom + GAP : anchor.top - GAP - height}px`;
  menu.value.style.left = `${Math.max(8, anchor.right - menu.value.offsetWidth)}px`;
  window.addEventListener("scroll", close, true);
};

const choose = (option) => {
  close();
  option.action();
};

onBeforeUnmount(() => window.removeEventListener("scroll", close, true));
</script>

<template>
  <span class="options">
    <button ref="button" type="button" class="client-icon-btn" :aria-label="label" :aria-expanded="isOpen" :popovertarget="menuId">
      <AppIcon name="more" :stroke-width="3.4" />
    </button>
    <div :id="menuId" ref="menu" popover class="menu" @toggle="onToggle">
      <button
        v-for="option in options"
        :key="option.label"
        type="button"
        class="menu__option"
        :class="{ 'menu__option--danger': option.danger }"
        @click="choose(option)"
      >
        <AppIcon :name="option.icon" :size="18" />{{ option.label }}
      </button>
    </div>
  </span>
</template>

<style scoped>
.options { flex: none; }
.menu {
  inset: auto;
  width: 220px;
  padding: 6px;
  border: 0;
  border-radius: 12px;
  background: var(--color-surface);
  box-shadow: var(--shadow-pop);
}
.menu__option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--color-text);
  font: 500 15px var(--font-sans);
  text-align: left;
  cursor: pointer;
}
.menu__option:hover { background: var(--color-bg); }
.menu__option--danger { color: var(--color-error); }
</style>

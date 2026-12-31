<script setup>
import BrandLogo from "../shared/BrandLogo.vue";

defineProps({ title: { type: String, required: true } });
</script>

<template>
  <div class="ui-theme auth">
    <section class="auth__brand">
      <div class="auth__name"><BrandLogo :size="40" /><span>Pingym</span></div>
      <div class="auth__pitch">
        <BrandLogo :size="200" />
        <p>Tu rutina, tu progreso y tu gym en un solo lugar.</p>
      </div>
      <p class="auth__audience">Para clientes de gimnasio y para quienes entrenan por su cuenta.</p>
    </section>

    <main class="auth__main">
      <div class="auth__panel">
        <BrandLogo class="auth__logo" :size="96" alt="Pingüinos de Pingym" />
        <header>
          <h1 class="ui-title">{{ title }}</h1>
          <p class="auth__intro"><slot name="intro" /></p>
        </header>
        <slot />
        <p class="auth__footer"><slot name="footer" /></p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.auth { min-height: 100dvh; background: var(--color-surface); }
.auth__brand { display: none; }
.auth__main { display: flex; justify-content: center; min-height: 100dvh; padding: calc(48px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom)); }
.auth__panel { display: flex; flex-direction: column; gap: 28px; width: 100%; max-width: 400px; }
.auth__panel header { display: flex; flex-direction: column; gap: 6px; }
.auth__intro { line-height: 24px; color: var(--color-text-sub); }
.auth__footer { margin-top: auto; text-align: center; font-size: 15px; color: var(--color-text-sub); }
.auth__footer :deep(a) {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 4px;
  color: var(--color-text);
  font-weight: 600;
  text-decoration: underline var(--color-secondary) 3px;
  text-underline-offset: 5px;
}

@media (min-width: 900px) {
  .auth { display: grid; grid-template-columns: minmax(420px, 1fr) minmax(480px, 1.1fr); }
  .auth__brand {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 40px;
    padding: 48px clamp(24px, 5vw, 72px);
    background: var(--color-text);
    color: #fff;
  }
  .auth__name { display: flex; align-items: center; gap: 12px; font-size: 20px; font-weight: 700; letter-spacing: -0.01em; }
  .auth__pitch { display: flex; flex-direction: column; gap: 32px; }
  .auth__pitch p { max-width: 18ch; font-size: clamp(34px, 3.6vw, 48px); line-height: 1.08; font-weight: 700; letter-spacing: -0.03em; }
  .auth__audience { font-size: 15px; color: var(--color-dark-sub); }
  .auth__main { align-items: center; }
  .auth__logo { display: none; }
  .auth__footer { margin-top: 0; }
}
</style>

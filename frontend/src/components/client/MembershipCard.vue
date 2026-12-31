<script setup>
import { computed } from "vue";

const props = defineProps({ membership: { type: Object, default: null } });

const daysLeft = computed(() => Math.max(0, props.membership?.days_remaining ?? 0));
const totalDays = computed(() => Math.max(props.membership?.duration_days ?? 0, daysLeft.value, 1));
const usedDays = computed(() => totalDays.value - daysLeft.value);
</script>

<template>
  <section class="membership" aria-label="Membresía">
    <template v-if="membership">
      <div class="membership__top">
        <span>Membresía {{ membership.membership_name }}</span>
        <span class="membership__status">Activa</span>
      </div>
      <p class="membership__days"><strong>{{ daysLeft }}</strong> {{ daysLeft === 1 ? "día restante" : "días restantes" }}</p>
      <div class="membership__bar" role="progressbar" aria-label="Días usados de la membresía" aria-valuemin="0" :aria-valuenow="usedDays" :aria-valuemax="totalDays">
        <div :style="{ width: `${(usedDays / totalDays) * 100}%` }" />
      </div>
    </template>
    <template v-else>
      <p class="client-heading">Sin membresía activa</p>
      <p class="membership__hint">Pide a tu gimnasio que la active o la renueve.</p>
    </template>
  </section>
</template>

<style scoped>
.membership { display: flex; flex-direction: column; gap: 10px; padding: 20px; border-radius: var(--radius-card); background: var(--color-text); color: #fff; }
.membership__top { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 15px; font-weight: 500; color: var(--color-dark-sub); }
.membership__status { padding: 4px 10px; border-radius: 999px; background: var(--color-secondary); color: var(--color-text); font-size: 13px; font-weight: 600; }
.membership__days { font-weight: 500; color: #e6e6e2; }
.membership__days strong { margin-right: 4px; font-size: 48px; line-height: 52px; font-weight: 700; letter-spacing: -0.03em; color: #fff; }
.membership__bar { height: 6px; margin-top: auto; border-radius: 3px; background: #3a3a38; overflow: hidden; }
.membership__bar div { height: 100%; border-radius: 3px; background: var(--color-secondary); }
.membership__hint { font-size: 15px; color: var(--color-dark-sub); }

@media (min-width: 900px) {
  .membership { gap: 14px; padding: 24px; }
  .membership__days { font-size: 20px; }
  .membership__days strong { font-size: 64px; line-height: 68px; }
}
</style>

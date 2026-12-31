<script setup>
import { computed, ref } from "vue";
import { getVisitDays } from "../../utils/attendance";
import { pluralize } from "../../utils/format";
import AppIcon from "./AppIcon.vue";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

const props = defineProps({ attendance: { type: Array, required: true } });

const now = new Date();
const month = ref(new Date(now.getFullYear(), now.getMonth(), 1));
const isCurrentMonth = computed(() => month.value.getTime() === new Date(now.getFullYear(), now.getMonth(), 1).getTime());
const changeMonth = (step) => {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + step, 1);
};

const monthName = computed(() => month.value.toLocaleDateString("es-ES", { month: "long" }));
const title = computed(() => `${monthName.value.charAt(0).toUpperCase()}${monthName.value.slice(1)} ${month.value.getFullYear()}`);
const dayCount = computed(() => new Date(month.value.getFullYear(), month.value.getMonth() + 1, 0).getDate());
// La semana empieza en lunes; getDay() devuelve 0 para el domingo
const firstColumn = computed(() => ((month.value.getDay() + 6) % 7) + 1);
const visitDays = computed(() => getVisitDays(props.attendance, month.value.getFullYear(), month.value.getMonth()));
</script>

<template>
  <div class="client-card calendar">
    <header class="calendar__header">
      <h3 class="calendar__title">{{ title }}</h3>
      <span class="client-sub" role="status">{{ pluralize(visitDays.size, "visita", "visitas") }}</span>
      <button type="button" class="client-icon-btn" aria-label="Mes anterior" @click="changeMonth(-1)"><AppIcon name="chevronLeft" :size="18" :stroke-width="2.2" /></button>
      <button type="button" class="client-icon-btn" aria-label="Mes siguiente" :disabled="isCurrentMonth" @click="changeMonth(1)"><AppIcon name="chevronRight" :size="18" :stroke-width="2.2" /></button>
    </header>
    <div class="calendar__grid calendar__weekdays" aria-hidden="true"><span v-for="(day, index) in WEEKDAYS" :key="index">{{ day }}</span></div>
    <ol class="calendar__grid" :aria-label="title">
      <li v-for="day in dayCount" :key="day" :style="day === 1 ? { gridColumnStart: firstColumn } : null">
        <span :class="{ calendar__visit: visitDays.has(day) }">{{ day }}<span v-if="visitDays.has(day)" class="visually-hidden">, asististe</span></span>
      </li>
    </ol>
    <p class="calendar__legend"><span aria-hidden="true" />Días en que registraste entrada</p>
  </div>
</template>

<style scoped>
.calendar { display: flex; flex-direction: column; gap: 10px; padding: 12px 16px 16px; border-radius: var(--radius-list); }
.calendar__header { display: flex; align-items: center; }
.calendar__title { flex: 1; font-size: 17px; font-weight: 600; }
.calendar__header .client-sub { margin-right: 4px; }
.calendar__header .client-icon-btn:last-child { margin-right: -12px; }
.calendar__header .client-icon-btn:disabled { opacity: 0.3; cursor: default; background: none; }
.calendar__grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); row-gap: 4px; list-style: none; text-align: center; font-size: 15px; }
.calendar__weekdays { font-size: 12px; font-weight: 500; color: var(--color-text-sub); }
.calendar__grid li { display: flex; justify-content: center; }
.calendar__grid li > span { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; }
.calendar__grid li > .calendar__visit { background: var(--color-secondary); font-weight: 700; }
.calendar__legend { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--color-text-sub); }
.calendar__legend span { width: 12px; height: 12px; border-radius: 50%; background: var(--color-secondary); }
</style>

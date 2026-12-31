<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../../services/api";
import { useAuthStore } from "../../stores/auth.store";
import { useLoader } from "../../composables/useLoader";
import { useToast } from "../../composables/useToast";
import { createQr, downloadPng, toSvgPath } from "../../utils/qr";
import LoadState from "../../components/shared/LoadState.vue";
import SectionHeader from "../../components/shared/SectionHeader.vue";
import StaffLayout from "../../components/staff/StaffLayout.vue";

const auth = useAuthStore();
const { showToast } = useToast();
const gymName = auth.user.gym_name;
const registerUrl = ref("");
const { loading, error, load, retry } = useLoader(async () => {
  registerUrl.value = (await api.get(`/qr/register/${auth.user.gym_id}`)).data.register_url;
});
onMounted(load);

const qr = computed(() => createQr(registerUrl.value));

const STEPS = [
  { title: "Pon el código a la vista", text: "En recepción, en un cartel o compártelo por WhatsApp." },
  { title: "El cliente lo escanea", text: "Con la cámara del celular. No necesita tener cuenta." },
  { title: "Se registra en tu gimnasio", text: `Llega al formulario con ${gymName} ya elegido.` },
];

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(registerUrl.value);
    showToast("Enlace copiado");
  } catch {
    showToast("No se pudo copiar. Selecciona el enlace y cópialo a mano.");
  }
};
const print = () => window.print();
</script>

<template>
  <StaffLayout>
    <div class="ui-page">
      <SectionHeader class="no-print" title="QR de registro" subtitle="Para que los clientes nuevos se registren solos en tu gimnasio." />

      <LoadState :loading="loading" :error="error" @retry="retry">
        <div class="columns">
          <section class="ui-card poster">
            <svg class="poster__code" :viewBox="`0 0 ${qr.size} ${qr.size}`" role="img" :aria-label="`Código QR para registrarse en ${gymName}`" shape-rendering="crispEdges">
              <path :d="toSvgPath(qr)" />
            </svg>
            <div class="poster__info">
              <h2 class="poster__gym">{{ gymName }}</h2>
              <p class="poster__print">Escanea el código para registrarte</p>
              <div class="ui-block no-print">
                <div class="ui-field">
                  <label for="register-link">Enlace de registro</label>
                  <input id="register-link" class="ui-input poster__link" :value="registerUrl" readonly @focus="$event.target.select()" />
                </div>
                <div class="poster__actions">
                  <button type="button" class="ui-btn ui-btn--small" @click="copyLink">Copiar enlace</button>
                  <button type="button" class="ui-btn ui-btn--light ui-btn--small" @click="downloadPng(qr, `QR ${gymName}.png`)">Descargar PNG</button>
                  <button type="button" class="ui-btn ui-btn--light ui-btn--small" @click="print">Imprimir</button>
                </div>
              </div>
            </div>
          </section>

          <section class="ui-card no-print">
            <h2 class="ui-heading">Cómo funciona</h2>
            <ol class="steps">
              <li v-for="(step, index) in STEPS" :key="step.title">
                <span class="steps__number" aria-hidden="true">{{ index + 1 }}</span>
                <div>
                  <p class="ui-row__title">{{ step.title }}</p>
                  <p class="ui-sub">{{ step.text }}</p>
                </div>
              </li>
            </ol>
          </section>
        </div>
      </LoadState>
    </div>
  </StaffLayout>
</template>

<style scoped>
.columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 20px; align-items: start; }
.poster { display: flex; flex-wrap: wrap; gap: 24px; }
.poster__code { flex: 0 0 200px; height: 200px; margin: 0 auto; border: 1px solid var(--color-border); border-radius: 16px; background: #fff; }
.poster__info { display: flex; flex-direction: column; gap: 12px; flex: 1 1 220px; min-width: 0; }
.poster__gym { font-size: 22px; line-height: 28px; font-weight: 700; overflow-wrap: anywhere; }
.poster__link { min-height: 44px; border-radius: 10px; font: 400 14px var(--font-mono); }
.poster__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.poster__print { display: none; }
.steps { display: flex; flex-direction: column; gap: 16px; margin-top: 16px; list-style: none; }
.steps li { display: flex; gap: 14px; }
.steps__number { display: flex; align-items: center; justify-content: center; flex: none; width: 32px; height: 32px; border-radius: 50%; background: var(--color-secondary); font-size: 15px; font-weight: 700; }

@media print {
  .no-print { display: none; }
  .columns { display: block; }
  .poster { flex-direction: column; align-items: center; text-align: center; }
  .poster__code { flex: none; width: 14cm; height: 14cm; border: 0; }
  .poster__print { display: block; font-size: 20px; }
}
</style>

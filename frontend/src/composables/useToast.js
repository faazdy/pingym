import { ref } from "vue";

const VISIBLE_MS = 3500;
const message = ref("");
let timer;

/** Aviso breve. Es compartido para que se siga viendo al cambiar de pantalla. */
export function useToast() {
  const showToast = (text) => {
    clearTimeout(timer);
    message.value = text;
    timer = setTimeout(() => (message.value = ""), VISIBLE_MS);
  };
  return { message, showToast };
}

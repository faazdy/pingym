import { ref } from "vue";
import { getApiMessage } from "../utils/apiError";

/** Estado de carga de una pantalla: ejecuta `fetchData` y guarda si está cargando o falló. */
export function useLoader(fetchData) {
  const loading = ref(true);
  const error = ref("");

  const load = async () => {
    error.value = "";
    try {
      await fetchData();
    } catch (err) {
      error.value = getApiMessage(err, "No pudimos cargar los datos. Revisa tu conexión.");
    } finally {
      loading.value = false;
    }
  };

  const retry = () => {
    loading.value = true;
    return load();
  };

  return { loading, error, load, retry };
}

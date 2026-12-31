/** Mensaje de la API, o uno general si no hubo respuesta. */
export const getApiMessage = (error, fallback) => error.response?.data?.message || fallback;

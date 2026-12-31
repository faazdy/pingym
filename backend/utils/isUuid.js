const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Evita que PostgreSQL falle con un 500 al recibir un id mal formado
export const isUuid = (value) => typeof value === "string" && UUID_PATTERN.test(value);

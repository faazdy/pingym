// Códigos de PostgreSQL: https://www.postgresql.org/docs/current/errcodes-appendix.html
export const isDuplicate = (error) => error.code === "23505";
export const isStillReferenced = (error) => error.code === "23503";

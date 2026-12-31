import { pluralize } from "./format";

const EXPIRING_DAYS = 7;

const describeEnd = (days) => {
  if (days === 0) return "Vence hoy";
  return days === 1 ? "Vence mañana" : `Vence en ${days} días`;
};

/** Situación de la membresía de un cliente de la lista del gym: `kind`, `tone` y `label`. */
export const getMembershipStatus = (client) => {
  if (!client?.membership_status) return { kind: "none", tone: "neutral", label: "Sin membresía" };
  const days = client.days_remaining;
  if (days <= EXPIRING_DAYS) return { kind: "expiring", tone: "warn", label: describeEnd(days) };
  return { kind: "active", tone: "ok", label: `${client.membership_name} · ${pluralize(days, "día", "días")}` };
};

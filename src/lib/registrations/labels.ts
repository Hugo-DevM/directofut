const STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente de revisión",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
  pendiente_pago: "Aprobada — pendiente de pago",
  pagada: "Pagada",
  cancelada: "Cancelada",
};

export function registrationStatusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

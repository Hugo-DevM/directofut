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

const STATUS_TONES: Record<string, "amber" | "forest" | "neutral" | "red"> = {
  pendiente: "amber",
  aprobada: "forest",
  rechazada: "red",
  pendiente_pago: "amber",
  pagada: "forest",
  cancelada: "red",
};

export function registrationStatusTone(status: string) {
  return STATUS_TONES[status] ?? "neutral";
}

// Estados en los que el equipo ya ocupa un lugar en el torneo (bloquea
// volver a solicitar e impide que el torneo aparezca de nuevo en "Torneos
// abiertos" del capitán) — rechazada y cancelada se excluyen a propósito,
// ambas permiten volver a solicitar.
export const ACTIVE_REGISTRATION_STATUSES = ["pendiente", "aprobada", "pendiente_pago", "pagada"];

export function registrationMessage(
  status: string,
  organizationName: string,
  notes: string | null,
  tournamentStillOpen: boolean,
) {
  switch (status) {
    case "pendiente":
      return `${organizationName} tiene tu solicitud. La respuesta aparece aquí.`;
    case "aprobada":
      return `${organizationName} confirmó tu inscripción. Ya pueden jugar.`;
    case "pendiente_pago":
      return `Te aceptaron. Paga la cuota directo a ${organizationName} y avísale — él confirma el pago aquí.`;
    case "pagada":
      return `Ya pagaste. Todo listo para jugar con ${organizationName}.`;
    case "rechazada":
      if (notes) {
        return `${organizationName}: ${notes}`;
      }
      return tournamentStillOpen
        ? `${organizationName} no escribió el motivo. Pregúntale antes de volver a intentar: la liga sigue abierta.`
        : `${organizationName} no escribió el motivo. Pregúntale antes de volver a intentar.`;
    default:
      return "";
  }
}

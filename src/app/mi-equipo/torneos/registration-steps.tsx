import { Check, X } from "@phosphor-icons/react/dist/ssr";

export type StepState = "ok" | "current" | "bad" | "pending";

const DOT_STYLES: Record<StepState, string> = {
  ok: "bg-forest text-white",
  bad: "bg-[#b42318] text-white",
  current: "shadow-[inset_0_0_0_9px_#ffb224]",
  pending: "shadow-[inset_0_0_0_3px_#d4d4d8]",
};

export function registrationSteps(status: string): { label: string; state: StepState }[] {
  switch (status) {
    case "pendiente":
      return [
        { label: "Enviada", state: "ok" },
        { label: "En revisión", state: "current" },
        { label: "Respuesta", state: "pending" },
      ];
    case "rechazada":
      return [
        { label: "Enviada", state: "ok" },
        { label: "Revisada", state: "ok" },
        { label: "Rechazada", state: "bad" },
      ];
    case "aprobada":
      return [
        { label: "Enviada", state: "ok" },
        { label: "Revisada", state: "ok" },
        { label: "Aprobada", state: "ok" },
      ];
    case "pendiente_pago":
      return [
        { label: "Enviada", state: "ok" },
        { label: "Revisada", state: "ok" },
        { label: "Falta el pago", state: "ok" },
      ];
    case "pagada":
      return [
        { label: "Enviada", state: "ok" },
        { label: "Revisada", state: "ok" },
        { label: "Pagada", state: "ok" },
      ];
    default:
      return [];
  }
}

export function RegistrationSteps({ status }: { status: string }) {
  const steps = registrationSteps(status);
  if (steps.length === 0) return null;

  return (
    <ol className="my-4 grid grid-cols-3">
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex flex-col gap-2">
          {index < steps.length - 1 ? (
            <span
              aria-hidden
              className={`absolute top-[17px] left-[34px] h-1 right-0 rounded ${
                step.state === "ok" ? "bg-forest" : "bg-zinc-200"
              }`}
            />
          ) : null}
          <span
            aria-hidden
            className={`relative z-[1] flex h-[34px] w-[34px] items-center justify-center rounded-full bg-white ${DOT_STYLES[step.state]}`}
          >
            {step.state === "ok" ? <Check aria-hidden size={18} weight="bold" /> : null}
            {step.state === "bad" ? <X aria-hidden size={18} weight="bold" /> : null}
          </span>
          <span
            className={`text-base font-bold ${step.state === "bad" ? "text-[#8f1b12]" : ""}`}
          >
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

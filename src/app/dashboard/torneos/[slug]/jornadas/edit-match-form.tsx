"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { updateMatch } from "./actions";

type Option = { id: string; label: string };

function toDatetimeLocal(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EditMatchForm({
  matchId,
  slug,
  fieldId,
  scheduledAt,
  refereeId,
  fieldOptions,
  refereeOptions,
}: {
  matchId: string;
  slug: string;
  fieldId: string | null;
  scheduledAt: string | null;
  refereeId: string | null;
  fieldOptions: Option[];
  refereeOptions: Option[];
}) {
  const boundAction = updateMatch.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <details className="mt-1">
      <summary className="cursor-pointer text-xs text-[var(--foreground)]/60 underline">
        Editar fecha/cancha/árbitro
      </summary>
      <form
        action={formAction}
        className="mt-2 flex flex-wrap items-end gap-3"
      >
        <FormField
          name="scheduledAt"
          label="Fecha y hora"
          type="datetime-local"
          required={false}
          defaultValue={toDatetimeLocal(scheduledAt)}
        />

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--foreground)]/80">Cancha</span>
          <select
            name="fieldId"
            defaultValue={fieldId ?? ""}
            className="rounded-lg border border-black/15 px-3 py-2"
          >
            <option value="">Sin asignar</option>
            {fieldOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--foreground)]/80">Árbitro</span>
          <select
            name="refereeId"
            defaultValue={refereeId ?? ""}
            className="rounded-lg border border-black/15 px-3 py-2"
          >
            <option value="">Sin asignar</option>
            {refereeOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-full border border-black/15 px-4 py-1.5 text-xs font-medium disabled:opacity-60"
        >
          {isPending ? "Guardando..." : "Guardar"}
        </button>

        {state?.error ? (
          <p className="w-full text-xs text-red-600">{state.error}</p>
        ) : null}
      </form>
    </details>
  );
}

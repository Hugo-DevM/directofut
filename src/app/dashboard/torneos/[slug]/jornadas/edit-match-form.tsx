"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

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
      <summary className="cursor-pointer text-xs font-semibold text-grass underline underline-offset-4">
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
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Cancha</span>
          <select
            name="fieldId"
            defaultValue={fieldId ?? ""}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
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
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Árbitro</span>
          <select
            name="refereeId"
            defaultValue={refereeId ?? ""}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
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
          className={BUTTON_GHOST_SM}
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

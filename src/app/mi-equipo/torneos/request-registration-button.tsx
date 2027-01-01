"use client";

import { useActionState } from "react";

import { requestRegistration } from "./actions";

export function RequestRegistrationButton({
  teamId,
  tournamentId,
  label = "Solicitar inscripción",
  className,
}: {
  teamId: string;
  tournamentId: string;
  label?: string;
  className?: string;
}) {
  const boundAction = requestRegistration.bind(null, teamId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <button
        type="submit"
        disabled={isPending}
        className={
          className ??
          "inline-flex min-h-[50px] items-center justify-center rounded-full bg-amber px-6 font-extrabold whitespace-nowrap text-amber-ink hover:bg-[#ffc04a] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
        }
      >
        {isPending ? "Enviando..." : label}
      </button>
      {state?.error ? <p className="text-base font-bold text-[#b42318]">{state.error}</p> : null}
    </form>
  );
}

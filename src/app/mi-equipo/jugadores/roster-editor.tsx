"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";

import { Minus, Plus, Warning, X } from "@phosphor-icons/react/dist/ssr";

import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import { Chips, TextField } from "@/components/panel/fields";
import { Jersey } from "@/components/panel/jersey";
import { PanelCard } from "@/components/panel/layout";
import { POSITIONS, type Position } from "@/lib/validations/player";

import { savePlayer, setPlayerStatus } from "./actions";

export type ActiveMember = {
  id: string;
  firstName: string;
  lastName: string;
  jerseyNumber: number | null;
  position: string | null;
};

type FormValues = {
  firstName: string;
  lastName: string;
  jerseyNumber: string;
  position: "" | Position;
};

const EMPTY_FORM: FormValues = { firstName: "", lastName: "", jerseyNumber: "", position: "" };

function NumberPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const n = value === "" ? null : Number(value);

  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className="text-base font-extrabold">
        Número
      </label>
      <div className="grid min-h-[54px] grid-cols-[50px_minmax(0,1fr)_50px] overflow-hidden rounded-[14px] border-2 border-zinc-300 bg-white focus-within:border-grass focus-within:ring-4 focus-within:ring-grass/15">
        <button
          type="button"
          aria-label="Uno menos"
          disabled={n !== null && n <= 0}
          onClick={() => onChange(String(Math.max(0, (n ?? 0) - 1)))}
          className="flex items-center justify-center bg-surface hover:bg-zinc-200 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
        >
          <Minus aria-hidden size={16} weight="bold" />
        </button>
        <input
          id={id}
          name="jerseyNumber"
          inputMode="numeric"
          autoComplete="off"
          placeholder="10"
          value={value}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
            onChange(digits === "" ? "" : String(Math.min(99, Number(digits))));
          }}
          className="w-full border-0 bg-transparent text-center font-mono text-xl font-semibold outline-none"
        />
        <button
          type="button"
          aria-label="Uno más"
          disabled={n !== null && n >= 99}
          onClick={() => onChange(String(Math.min(99, (n ?? -1) + 1)))}
          className="flex items-center justify-center bg-surface hover:bg-zinc-200 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
        >
          <Plus aria-hidden size={16} weight="bold" />
        </button>
      </div>
    </div>
  );
}

export function RosterEditor({
  teamId,
  members,
}: {
  teamId: string;
  members: ActiveMember[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [confirmingBaja, setConfirmingBaja] = useState(false);

  const boundAction = savePlayer.bind(null, teamId, selectedId);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !isPending && state === null) {
      setSelectedId(null);
      setForm(EMPTY_FORM);
      setConfirmingBaja(false);
    }
    wasPending.current = isPending;
  }, [isPending, state]);

  const selectedMember = members.find((m) => m.id === selectedId) ?? null;

  const numberGroups = new Map<number, ActiveMember[]>();
  for (const member of members) {
    if (member.jerseyNumber === null) continue;
    const group = numberGroups.get(member.jerseyNumber) ?? [];
    group.push(member);
    numberGroups.set(member.jerseyNumber, group);
  }
  const duplicateGroup = Array.from(numberGroups.values()).find((g) => g.length > 1) ?? null;
  const duplicateIds = new Set(duplicateGroup?.map((m) => m.id) ?? []);

  const takenNumbers = new Set(
    members.map((m) => m.jerseyNumber).filter((n): n is number => n !== null),
  );
  const freeNumbers: number[] = [];
  for (let i = 1; i <= 99 && freeNumbers.length < 8; i++) {
    if (!takenNumbers.has(i)) freeNumbers.push(i);
  }

  const typedNumber = form.jerseyNumber === "" ? null : Number(form.jerseyNumber);
  const clashingMember =
    typedNumber === null
      ? null
      : (members.find((m) => m.id !== selectedId && m.jerseyNumber === typedNumber) ?? null);

  const saveDisabled =
    !form.firstName.trim() || !form.lastName.trim() || typedNumber === null || clashingMember !== null;

  function openNew() {
    setSelectedId(null);
    setForm(EMPTY_FORM);
    setConfirmingBaja(false);
  }

  function openEdit(member: ActiveMember) {
    setSelectedId(member.id);
    setForm({
      firstName: member.firstName,
      lastName: member.lastName,
      jerseyNumber: member.jerseyNumber !== null ? String(member.jerseyNumber) : "",
      position: (member.position as Position | null) ?? "",
    });
    setConfirmingBaja(false);
  }

  function resolveDuplicate() {
    if (!duplicateGroup) return;
    const target = duplicateGroup.find((m) => m.position !== "Portero") ?? duplicateGroup[duplicateGroup.length - 1];
    openEdit(target);
  }

  async function confirmBaja() {
    if (!selectedId) return;
    await setPlayerStatus(selectedId, "baja");
    openNew();
  }

  const previewLastName = form.lastName || form.firstName || "Apellido";

  return (
    <div
      className="grid gap-5"
      style={{ gridTemplateColumns: "minmax(0,1fr)" }}
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          {duplicateGroup ? (
            <div className="flex items-start gap-3.5 rounded-2xl bg-[#ffe9bf] px-[18px] py-4 text-amber-ink">
              <Warning aria-hidden size={24} weight="fill" className="mt-0.5 shrink-0" />
              <span className="flex-1">
                <b>El {duplicateGroup[0].jerseyNumber} está repetido.</b> Lo traen{" "}
                {duplicateGroup.map((m) => `${m.firstName} ${m.lastName}`).join(" y ")}.
              </span>
              <button
                type="button"
                onClick={resolveDuplicate}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-zinc-950 px-[18px] text-base font-extrabold whitespace-nowrap text-white hover:bg-forest"
              >
                Cambiar uno
              </button>
            </div>
          ) : null}

          {members.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-white p-6 sm:p-[30px]">
              <h3 className="text-xl font-extrabold">Aquí van tus jugadores</h3>
              <p className="max-w-[52ch] text-zinc-600">
                Agrega al primero con nombre y número. Lo demás es opcional.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {members
                .slice()
                .sort((a, b) => (a.jerseyNumber ?? 0) - (b.jerseyNumber ?? 0))
                .map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={member.id === selectedId}
                    aria-label={`Editar a ${member.firstName} ${member.lastName}, número ${member.jerseyNumber ?? "sin número"}`}
                    onClick={() => openEdit(member)}
                    className={`relative flex flex-col items-center gap-1 rounded-2xl bg-white px-3 pt-[46px] pb-4.5 text-center transition-shadow hover:shadow-[inset_0_0_0_2px_#d4d4d8] ${
                      member.id === selectedId ? "shadow-[inset_0_0_0_3px_#0f7a3d]" : ""
                    }`}
                  >
                    {duplicateIds.has(member.id) ? (
                      <span className="absolute top-2.5 left-2.5 z-[1] inline-flex items-center gap-[5px] rounded-full bg-[#ffe3ab] py-[3px] pr-[10px] pl-1.5 text-base font-bold text-amber-ink">
                        <Warning aria-hidden size={14} weight="fill" />
                        Repetido
                      </span>
                    ) : null}
                    <Jersey
                      className="mb-2.5 transition-transform"
                      lastName={member.lastName}
                      number={member.jerseyNumber ?? "?"}
                      position={member.position}
                    />
                    <span className="text-[19px] leading-tight font-extrabold">
                      {member.firstName} {member.lastName}
                    </span>
                    <span className="text-zinc-600">{member.position || "Sin posición"}</span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <PanelCard className="col flex flex-col gap-4.5 lg:sticky lg:top-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[28px]">{selectedMember ? "Editar" : "Agregar jugador"}</h2>
            {selectedMember ? (
              <button
                type="button"
                aria-label="Cerrar"
                onClick={openNew}
                className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-zinc-100"
              >
                <X aria-hidden size={22} />
              </button>
            ) : null}
          </div>

          <div
            className={`rounded-[14px] p-4 ${form.position === "Portero" ? "bg-[#fff1d4]" : "bg-[#e3f1e8]"}`}
          >
            <Jersey
              className="max-w-[150px]"
              lastName={previewLastName}
              number={typedNumber ?? "?"}
              position={form.position || null}
            />
          </div>

          <form action={formAction} className="flex flex-col gap-4.5">
            <div className="grid grid-cols-2 gap-3">
              <TextField
                name="firstName"
                label="Nombre"
                placeholder="Iván"
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
              />
              <TextField
                name="lastName"
                label="Apellidos"
                placeholder="Cruz"
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
              />
            </div>

            <NumberPicker
              value={form.jerseyNumber}
              onChange={(v) => setForm((f) => ({ ...f, jerseyNumber: v }))}
            />
            {clashingMember ? (
              <p className="-mt-2 text-base font-bold text-[#b42318]">
                El {typedNumber} ya lo trae {clashingMember.firstName} {clashingMember.lastName}.
              </p>
            ) : null}

            <div className="-mt-1 flex flex-col gap-[7px]">
              <span className="text-base text-zinc-600">Libres</span>
              <div className="flex flex-wrap gap-1.5">
                {freeNumbers.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={form.jerseyNumber === String(n)}
                    onClick={() => setForm((f) => ({ ...f, jerseyNumber: String(n) }))}
                    className={`inline-flex min-h-11 min-w-12 items-center justify-center rounded-full border-2 px-2.5 font-mono font-bold ${
                      form.jerseyNumber === String(n)
                        ? "border-forest bg-forest text-white"
                        : "border-zinc-300 bg-white hover:border-zinc-500"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <input type="hidden" name="position" value={form.position} />
            <Chips
              label="Posición (opcional)"
              options={POSITIONS.map((p) => ({ value: p, label: p }))}
              values={form.position ? [form.position] : []}
              onToggle={(p) =>
                setForm((f) => ({ ...f, position: f.position === p ? "" : p }))
              }
            />

            <button type="submit" disabled={saveDisabled || isPending} className={BUTTON_PRIMARY}>
              {isPending ? "Guardando..." : selectedMember ? "Guardar cambios" : "Agregar jugador"}
            </button>

            {state?.error ? (
              <p role="alert" className="font-bold text-[#b42318]">
                {state.error}
              </p>
            ) : null}
          </form>

          {selectedMember ? (
            confirmingBaja ? (
              <div className="flex flex-col gap-3 rounded-[14px] bg-[#fbe0dc] p-4 text-[#701208]">
                <span>
                  <b>¿Dar de baja a {selectedMember.firstName} {selectedMember.lastName}?</b> Su número
                  queda libre.
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingBaja(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-full px-4.5 text-base font-extrabold shadow-[inset_0_0_0_2px_#d4d4d8]"
                  >
                    Conservar
                  </button>
                  <button
                    type="button"
                    onClick={confirmBaja}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#b42318] px-4.5 text-base font-extrabold text-white hover:bg-[#8f1b12]"
                  >
                    Dar de baja
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingBaja(true)}
                className="self-center font-extrabold text-[#b42318] underline underline-offset-4"
              >
                Dar de baja
              </button>
            )
          ) : null}
        </PanelCard>
      </div>
    </div>
  );
}

/**
 * Helpers de fecha para los campos DateField/DateRangeField del panel.
 * Fechas siempre en ISO (YYYY-MM-DD), mediodía UTC para evitar líos de
 * huso horario al sumar/restar días. Portado de la lógica de
 * `Resumen.dc.html` (`grid`/`fecha`/`rango`/`semanas`) en
 * public/directofut-panel/directofut-panel/.
 */

export const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

export function toDate(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

export function addDays(iso: string, n: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function shortLabel(iso: string): string {
  const d = toDate(iso);
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`;
}

export function longLabel(iso: string): string {
  const d = toDate(iso);
  return `${DIAS[d.getUTCDay()]} ${shortLabel(iso)} ${d.getUTCFullYear()}`;
}

export function weeksBetween(a: string, b: string): number {
  if (!a || !b) return 0;
  return Math.floor((toDate(b).getTime() - toDate(a).getTime()) / 6048e5);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

export function shiftMonth(monthIso: string, delta: number): string {
  const y = Number(monthIso.slice(0, 4));
  const m = Number(monthIso.slice(5, 7)) - 1;
  return new Date(Date.UTC(y, m + delta, 1, 12)).toISOString().slice(0, 7);
}

export type CalendarDay = {
  n: number;
  iso: string;
  out: boolean;
  isToday: boolean;
  disabled: boolean;
  selected: boolean;
  inRange: boolean;
  label: string;
};

export function monthGrid(
  monthIso: string,
  opts: {
    min?: string;
    isSelected: (iso: string) => boolean;
    inRange?: (iso: string) => boolean;
  },
): { monthLabel: string; days: CalendarDay[] } {
  const y = Number(monthIso.slice(0, 4));
  const m = Number(monthIso.slice(5, 7)) - 1;
  const first = `${monthIso}-01`;
  const lead = (toDate(first).getUTCDay() + 6) % 7;
  const len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const total = Math.ceil((lead + len) / 7) * 7;
  const today = todayIso();

  const days: CalendarDay[] = [];
  for (let i = 0; i < total; i++) {
    const iso = addDays(first, i - lead);
    days.push({
      n: Number(iso.slice(8)),
      iso,
      out: monthOf(iso) !== monthIso,
      isToday: iso === today,
      disabled: Boolean(opts.min && iso < opts.min),
      selected: opts.isSelected(iso),
      inRange: opts.inRange ? opts.inRange(iso) : false,
      label: longLabel(iso),
    });
  }

  return { monthLabel: `${MESES[m]} ${y}`, days };
}

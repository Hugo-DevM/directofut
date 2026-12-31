-- Fase 3 (núcleo restante): desempate configurable (RF-043). La especificación
-- §7.3 ya define el orden por defecto (puntos → diferencia de goles → goles a
-- favor → resultado entre empatados); lo configurable es si se aplica el
-- cuarto criterio (enfrentamiento directo) antes de llegar al desempate final
-- por nombre. Ver docs/04-BASE-DATOS.md §4.3-octies.

alter table public.tournaments
  add column use_head_to_head_tiebreaker boolean not null default false;

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type GoalsContextValue = {
  goals: number;
  score: () => void;
  reset: () => void;
};

const GoalsContext = createContext<GoalsContextValue | null>(null);

/**
 * Estado compartido del número de goles: lo consumen el marcador del hero,
 * el partido, la tabla, la lista de partidos, los goles del 10 y el
 * marcador de focos. Ver design/HANDOFF.md.
 */
export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = useState(0);
  const score = useCallback(() => setGoals((g) => (g + 1) % 10), []);
  const reset = useCallback(() => setGoals(0), []);
  const value = useMemo(() => ({ goals, score, reset }), [goals, score, reset]);

  return (
    <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>
  );
}

export function useGoals() {
  const ctx = useContext(GoalsContext);
  if (!ctx) {
    throw new Error("useGoals debe usarse dentro de GoalsProvider");
  }
  return ctx;
}

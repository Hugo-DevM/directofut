import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    setupFiles: ["./tests/setup-env.ts"],
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    exclude: ["node_modules/**", "tests/e2e/**"],
    // Las pruebas de integración hacen varias llamadas reales a la API de
    // Supabase (crear usuarios, insertar filas); el default de 5s se queda
    // corto en las que crean varios fixtures.
    testTimeout: 20_000,
    // Vitest corre los archivos de prueba en paralelo por defecto. Varias
    // suites de integración llaman signInWithPassword casi al mismo tiempo
    // y, juntas, rebasan el límite de tasa de autenticación del proyecto
    // Supabase real (confirmado el 2026-12-31: solo fallaba corriendo la
    // suite completa, nunca un archivo de integración aislado). Correr los
    // archivos en serie es más lento pero elimina esa ráfaga.
    fileParallelism: false,
  },
});

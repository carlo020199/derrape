import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "apps/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/dist/**"],
    // En hilos y no en procesos: Colyseus confunde process.send de los procesos de Vitest con PM2.
    pool: "threads",
    // Margen para ejecutar la suite entera con la CPU cargada (los tests de pista y de bots son pesados).
    testTimeout: 30_000,
  },
});

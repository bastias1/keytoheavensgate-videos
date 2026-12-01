import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // The Desktop App is a separate project that will move to its own repository.
  test: { exclude: [...configDefaults.exclude, "desktop/**"] },
});

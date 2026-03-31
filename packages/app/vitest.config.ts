import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["test/**/*.spec.ts"],
    environment: "../../custom-environment.js",
  },
});

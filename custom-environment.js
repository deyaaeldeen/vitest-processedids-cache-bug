// Custom vitest environment that uses the "__vitest__" Vite environment
// instead of the default "ssr" used by the built-in "node" environment.
//
// The built-in "node" environment has viteEnvironment: "ssr".
// The "ssr" Vite environment has noExternal: true (set by vitest), which
// prevents the processedIds cache bug from manifesting.
// The "__vitest__" Vite environment has noExternal: [] (set by vitest), which
// allows the processedIds cache to be populated and triggers the bug.
export default {
  name: "custom-node",
  viteEnvironment: "__vitest__",
  async setup(global, options) {
    return { teardown() {} };
  }
};

# Vitest processedIds Cache Poisoning Reproduction

Minimal reproduction for [vitest#10028](https://github.com/vitest-dev/vitest/issues/10028) — a cache poisoning bug in Vite's import analysis `processedIds` that causes the wrong version of a package to be loaded at runtime.

## Quick Start

```bash
pnpm install
cd packages/app
npx vitest run
```

**Expected:** All 3 tests pass  
**Actual:** 2 tests fail — `foo` is `undefined` because `my-lib` v1 (which doesn't export `foo`) is loaded instead of v2

## Bug Mechanism

### Setup

- **`my-lib` v1** (in `external/my-lib-v1/`): Exports only `bar`
- **`my-lib` v2** (in `packages/my-lib/`): Exports `bar` + `foo` (workspace package)
- **`consumer`** (in `external/consumer/`): Non-workspace package, depends on `my-lib` v1
- **`wrapper`** (in `packages/wrapper/`): Workspace package, depends on `my-lib` v2 (via `workspace:*`)

### What Happens

1. **`consumer/index.js`** is transformed by Vite's import analysis plugin. The plugin calls `shouldExternalize("my-lib")` for consumer's import. Since consumer is in `node_modules`, its `my-lib` resolves to v1 (also in `node_modules`). `isExternalizable` returns `true`, and **the result is cached in `processedIds`**: `processedIds.set("my-lib", true)`.

2. The bare specifier `"my-lib"` is kept in the transformed code. The module runner loads v1 externally and stores it at URL `"my-lib"` in its `evaluatedModules.urlToIdModuleMap`.

3. **`wrapper/index.js`** is transformed. Its import of `"my-lib"` hits the **`processedIds` cache** (keyed by bare specifier only, ignoring the importer). The cache says `true` (external), so the bare specifier is kept — even though wrapper's `my-lib` should resolve to the workspace v2.

4. The module runner receives `"my-lib"` and checks `getModuleByUrl("my-lib")` → finds the v1 module (cached at step 2) → returns v1 instead of v2.

5. `foo` is `undefined` because v1 doesn't export it.

### Root Cause

The `processedIds` cache in Vite's import analysis plugin (`createIsExternal` function) uses only the bare specifier as the cache key, **ignoring the importer**. This means the first resolution of a bare specifier determines the externalization decision for ALL subsequent imports of that specifier, regardless of which package is importing it.

### Why the Custom Environment Matters

The built-in `node` environment sets `viteEnvironment: "ssr"`. The `ssr` Vite environment has `noExternal: true`, which short-circuits `shouldExternalize` to always return `false` (never external) — so `processedIds` is never populated.

The custom environment sets `viteEnvironment: "__vitest__"`. The `__vitest__` Vite environment has `noExternal: []` (empty array, not `true`), which allows `shouldExternalize` to actually run and populate `processedIds`.

The bug affects any environment where `noExternal` is not `true` (boolean) — including `__vitest__`, which is used by vitest's own module runner on the server side.

## File Structure

```
├── custom-environment.js       # Custom env with viteEnvironment: "__vitest__"
├── external/
│   ├── consumer/               # Non-workspace pkg, depends on my-lib v1
│   │   ├── index.js            # import { bar } from "my-lib"
│   │   └── package.json
│   └── my-lib-v1/              # v1: only exports bar
│       ├── index.js
│       └── package.json
├── packages/
│   ├── app/                    # Test package
│   │   ├── test/basic.spec.ts
│   │   ├── vitest.config.ts
│   │   └── package.json
│   ├── my-lib/                 # v2: exports bar + foo (workspace)
│   │   ├── index.js
│   │   └── package.json
│   └── wrapper/                # Workspace pkg, depends on my-lib v2
│       ├── index.js
│       ├── helper.js
│       └── package.json
├── package.json
└── pnpm-workspace.yaml
```

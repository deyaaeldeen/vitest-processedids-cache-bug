// Import consumer first — triggers externalization of "my-lib"
// because consumer is a non-workspace package whose import of "my-lib"
// resolves to v1 in node_modules. The processedIds cache stores
// my-lib -> external=true.
import { result } from "consumer";

// Import wrapper — has multiple files importing "my-lib".
// wrapper should resolve my-lib to v2 (workspace), but due to the
// processedIds cache, the module runner returns v1 instead.
import { getResult, getHelperResult } from "wrapper";

import { describe, it, expect } from "vitest";

describe("version resolution", () => {
  it("consumer uses v1", () => {
    expect(result).toBe("consumer got: bar-from-v1");
  });

  it("wrapper/index.js gets v2 foo", () => {
    // wrapper/index.js is the first wrapper file to import my-lib.
    // It gets the correct v2 via Vite transform (new module, not cached).
    expect(getResult().foo).toBe("foo-from-v2");
  });

  it("wrapper/helper.js also gets v2 foo", () => {
    // BUG: wrapper/helper.js imports my-lib, but the server returns
    // {cache: true} since v2 is already in its module graph. The module
    // runner then returns the v1 module (cached at URL "my-lib") instead
    // of v2, so foo is undefined.
    expect(getHelperResult()).toBe("foo-from-v2");
  });
});

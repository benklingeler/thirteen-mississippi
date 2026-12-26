import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  accountId: "5c620efb31582f7de8a885bd2487827e",
  worker: {
    name: "thirteen-mississippi",
    entrypoint,
    compatibilityDate: "2026-12-01",
    workersDev: true,
    previewUrls: false,
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // Per address: stops scripts from opening tables or guessing codes. Workers of one account
      // that use the same namespace share a counter, so these numbers have to be our own.
      CREATE_LIMIT: bindings.rateLimit({ namespace: "1301", simple: { limit: 10, period: 60 } }),
      CONNECT_LIMIT: bindings.rateLimit({ namespace: "1302", simple: { limit: 40, period: 60 } }),
    },
    exports: {
      Table: exports.durableObject({ storage: "sqlite" }),
      Matchmaker: exports.durableObject({ storage: "sqlite" }),
    },
    observability: { enabled: true },
  },
});

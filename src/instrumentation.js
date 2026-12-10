export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { initConsoleLogCapture } = await import("@/lib/consoleLogBuffer");
    initConsoleLogCapture();

    // Server-only: lets capabilities.js read the synced catalog without pulling
    // node:fs into the dashboard's browser bundle.
    const { installCatalogSource } = await import("open-sse/providers/catalogOverride.js");
    await installCatalogSource();

    // Server-only: the caps a user declared for a custom model live in the
    // database; handed to capabilities.js the same way.
    const { installCustomCapsSource } = await import("open-sse/providers/customCapsOverride.js");
    await installCustomCapsSource();

    const { startModelCatalogSync } = await import("@/lib/modelCatalog/sync.js");
    startModelCatalogSync();

    // The root layout's bootstrap is prerendered at build time in production, so it
    // never starts the auto-ping scheduler; without this, a restart left pings off
    // until someone re-saved the auto-ping settings.
    const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build"
      || process.env.NEXT_PHASE === "phase-export";
    if (!isBuildPhase) {
      try {
        const { getSettings } = await import("@/lib/localDb");
        const { configureQuotaAutoPing } = await import("@/shared/services/quotaAutoPing");
        configureQuotaAutoPing(await getSettings());
      } catch (e) {
        console.warn("[AutoPing] startup failed:", e?.message || e);
      }
    }
  }
}

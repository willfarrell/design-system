import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "design-system",
		compatibilityDate: "2026-03-10",
		compatibilityFlags: ["global_fetch_strictly_public", "nodejs_compat"],
		domains: ["design-system.willfarrell.ca"],
		observability: {
			enabled: false,
			headSamplingRate: 1,
			logs: {
				enabled: true,
				invocationLogs: false,
			},
		},
		workersDev: true,
		previewUrls: true,
	},
});

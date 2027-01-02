import { sequence } from "@sveltejs/kit/hooks";
import applyCacheControlMiddleware from "@willfarrell-ds/svelte/hooks/applyCacheControlMiddleware.js";
import createIntegrityMiddleware from "@willfarrell-ds/svelte/hooks/integrityMiddleware.js";
import removeCommentsMiddleware from "@willfarrell-ds/svelte/hooks/removeCommentsMiddleware.js";
import removeDuplicateImportMiddleware from "@willfarrell-ds/svelte/hooks/removeDuplicateImportMiddleware.js";
import removeOnEventsMiddleware from "@willfarrell-ds/svelte/hooks/removeOnEventsMiddleware.js";
import tardisecMiddleware from "#hooks/tardisecMiddleware.js";

export { handleError } from "./hooks/handleError.js";

export const handle = sequence(
	applyCacheControlMiddleware,
	createIntegrityMiddleware(__SCRIPT_INTEGRITY__),
	tardisecMiddleware,
	removeCommentsMiddleware,
	removeOnEventsMiddleware,
	removeDuplicateImportMiddleware,
);

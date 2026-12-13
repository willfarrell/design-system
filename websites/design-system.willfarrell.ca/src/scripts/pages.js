export const externalLinkPath = "/r/external";

export default Object.keys(import.meta.glob("../routes/**/+page.svelte"))
	.map(
		(path) =>
			path
				.replace(/^\.\.\/routes/, "")
				.replace(/\/\+page\.svelte$/, "")
				.replace(/\/\([^/]+\)/g, "") || "/",
	)
	.filter((loc) => !loc.includes("[") && loc !== externalLinkPath)
	.sort();

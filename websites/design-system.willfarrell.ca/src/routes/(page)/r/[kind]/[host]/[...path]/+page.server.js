import { error, redirect } from "@sveltejs/kit";
import { parse } from "@willfarrell-ds/svelte/utils/externalLink.js";
import {
	externalLinkPath,
	externalLinkSameSiteHosts,
} from "#scripts/pages.js";

export const trailingSlash = "ignore";

export const load = ({ url, setHeaders }) => {
	const link = parse(url, {
		path: externalLinkPath,
		sameSiteHosts: externalLinkSameSiteHosts,
	});
	if (!link) {
		setHeaders({ "Cache-Control": "no-store" });
		error(400, "Invalid link");
	}
	const { href, host, origin } = link.destination;
	if (link.kind !== "cross-origin") {
		setHeaders({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
		redirect(307, href, { external: true });
	}
	setHeaders({
		"Connection-Allowlist": `(response-origin "${origin}/*"); redirects=allow`,
		"X-Robots-Tag": "noindex",
	});
	return { href, host };
};

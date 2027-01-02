<script>
import { getContext } from "svelte";
import { page } from "$app/state";
import allowedAttributes from "../utils/attributes.js";
import { build } from "../utils/externalLink.js";
import safeHref from "../utils/safeHref.js";

const elementAttributes = new Set([
	"alt",
	"coords",
	"download",
	"href",
	"ping",
	"referrerpolicy",
	"rel",
	"shape",
	"target",
]);

const { ...rawProps } = $props();
const externalLinkPath = getContext("externalLinkPath");
const sameSiteHosts = getContext("externalLinkSameSiteHosts");
const path = $derived.by(() => {
	try {
		return page.url.pathname + page.url.hash;
	} catch {
		return "";
	}
});

const siteHost = $derived.by(() => {
	try {
		return page.url.host;
	} catch {
		return "";
	}
});

const props = $derived.by(() => {
	const p = { ...rawProps, href: safeHref(rawProps.href) };
	if (p.href?.substring(0, 8) === "https://") {
		const externalLink = build(p.href, {
			path: externalLinkPath,
			siteHost,
			sameSiteHosts,
		});
		if (externalLink) {
			const rel = `${p.rel ?? ""}`.split(/\s+/).filter(Boolean);
			if (!rel.includes("external")) rel.push("external");
			p.href = externalLink;
			p.rel = rel.join(" ");
		} else {
			p.rel ??= "noreferrer";
			p.target ??= "_blank";
		}
	}
	if (p.href === path) {
		p["aria-current"] ??= "page";
	}
	return p;
});
</script>

<!-- biome-ignore lint/a11y/useAltText: alt is passed via props by consumer -->
<area {...allowedAttributes(props, elementAttributes)} />

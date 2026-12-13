<script>
import { getContext } from "svelte";
import { page } from "$app/state";
import allowedAttributes from "../utils/attributes.js";
import safeHref from "../utils/safeHref.js";

const elementAttributes = new Set([
	"download",
	"href",
	"hreflang",
	"ping",
	"referrerpolicy",
	"rel",
	"target",
	"type",
]);

const { children, ...rawProps } = $props();
const externalLinkPath = getContext("externalLinkPath");

const path = $derived.by(() => {
	try {
		return page.url.pathname + page.url.hash;
	} catch {
		return "";
	}
});

const from = $derived.by(() => {
	try {
		return page.url.pathname + page.url.search;
	} catch {
		return "";
	}
});

const props = $derived.by(() => {
	const p = { ...rawProps, href: safeHref(rawProps.href) };
	if (p.href?.substring(0, 8) === "https://") {
		if (typeof externalLinkPath === "string" && externalLinkPath) {
			const params = new URLSearchParams({ url: p.href });
			if (from) params.set("from", from);
			const rel = `${p.rel ?? ""}`.split(/\s+/).filter(Boolean);
			if (!rel.includes("external")) rel.push("external");
			p.href = `${externalLinkPath}?${params}`;
			p.rel = rel.join(" ");
		} else {
			// noreferrer excluded because `Referrer-Policy: noreferrer` should be in place
			p.rel ??= "noopener";
			p.target ??= "_blank";
		}
	}
	if (p.href === path) {
		p["aria-current"] ??= "page";
	}
	return p;
});
</script>

<!-- biome-ignore lint/a11y/useValidAnchor: href is passed via props by consumer -->
<a {...allowedAttributes(props, elementAttributes)}
  >{@render children?.()}{#if props.target === "_blank"}<span
      class="visually-hidden"> (opens in new tab)</span
    >{/if}</a
>

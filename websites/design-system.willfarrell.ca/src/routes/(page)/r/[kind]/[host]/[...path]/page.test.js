import assert from "node:assert";
import { describe, it } from "node:test";
import {
	page,
	render,
} from "../../../../../../../../../packages/svelte/render.testutil.js";

const data = {
	href: "https://example.org:8443/a%2Fb?b=1&c=2",
	host: "example.org:8443",
};

page.url = new URL(
	"https://www.example.com/r/cross-origin/example.org:8443/a%2Fb?b=1&c=2",
);

const renderPage = (context) =>
	render(new URL("./+page.svelte", import.meta.url).href, { data }, context);

describe("external link notice page", () => {
	it("is not indexed and has no meta refresh", async () => {
		const { head } = await renderPage();
		assert.match(head, /<meta name="robots" content="noindex"\/>/);
		assert.match(head, /<title>Leaving this site \| Design System<\/title>/);
		assert.doesNotMatch(head, /http-equiv/i);
	});

	it("loads its script as an external module", async () => {
		const { head } = await renderPage();
		assert.match(
			head,
			/<script type="module" src="[^"]*externalLinkNotice\.js"><\/script>/,
		);
	});

	it("shows the full destination with the host marked", async () => {
		const { body } = await renderPage();
		assert.match(body, /<h1>You are leaving this site<\/h1>/);
		assert.match(
			body,
			/<p>https:\/\/<strong>example\.org:8443<\/strong>\/a%2Fb\?b=1&amp;c=2<\/p>/,
		);
	});

	it("puts a plain back link to the home page first, above the heading", async () => {
		const { body } = await renderPage();
		assert.match(body, /<article><a href="\/" class="back">Back<\/a>\s*<h1>/);
	});

	it("links to the destination and back as separate links", async () => {
		const { body } = await renderPage();
		assert.strictEqual(body.match(/<a /g).length, 2);
		assert.match(
			body,
			/<a href="https:\/\/example\.org:8443\/a%2Fb\?b=1&amp;c=2" class="button" rel="noopener" target="_blank">Continue <span class="visually-hidden">to example\.org:8443<\/span><span class="visually-hidden">\(opens in new tab\)<\/span><\/a>/,
		);
	});

	it("keeps the destination link direct when the external link path is set", async () => {
		const { body } = await renderPage(new Map([["externalLinkPath", "/r"]]));
		assert.match(
			body,
			/<a href="https:\/\/example\.org:8443\/a%2Fb\?b=1&amp;c=2" /,
		);
		assert.doesNotMatch(body, /href="\/r\//);
	});
});

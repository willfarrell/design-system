import assert from "node:assert";
import { describe, it } from "node:test";
import { render } from "../../../../../../../packages/svelte/render.testutil.js";

const data = {
	href: "https://example.org:8443/a?b=1&c=2",
	host: "example.org:8443",
	from: "/demo/link?x=1",
};

const renderPage = (context) =>
	render(new URL("./+page.svelte", import.meta.url).href, { data }, context);

describe("r/external page", () => {
	it("is not indexed and has no meta refresh", async () => {
		const { head } = await renderPage();
		assert.match(head, /<meta name="robots" content="noindex"\/>/);
		assert.match(head, /<title>Leaving this site \| Design System<\/title>/);
		assert.doesNotMatch(head, /http-equiv/i);
	});

	it("shows the full destination with the host marked", async () => {
		const { body } = await renderPage();
		assert.match(body, /<h1>You are leaving this site<\/h1>/);
		assert.match(
			body,
			/<p>https:\/\/<strong>example\.org:8443<\/strong>\/a\?b=1&amp;c=2<\/p>/,
		);
	});

	it("puts the back link first, above the heading", async () => {
		const { body } = await renderPage();
		assert.match(
			body,
			/<article><a href="\/demo\/link\?x=1" class="back">Back<\/a>\s*<h1>/,
		);
	});

	it("links to the destination and back as separate links", async () => {
		const { body } = await renderPage();
		assert.strictEqual(body.match(/<a /g).length, 2);
		assert.match(
			body,
			/<a href="https:\/\/example\.org:8443\/a\?b=1&amp;c=2" class="button" rel="noopener" target="_blank">Continue <span class="visually-hidden">to example\.org:8443<\/span><span class="visually-hidden">\(opens in new tab\)<\/span><\/a>/,
		);
		assert.match(body, /<a href="\/demo\/link\?x=1" class="back">Back<\/a>/);
	});

	it("keeps the destination link direct when the external link path is set", async () => {
		const { body } = await renderPage(
			new Map([["externalLinkPath", "/r/external"]]),
		);
		assert.match(
			body,
			/<a href="https:\/\/example\.org:8443\/a\?b=1&amp;c=2" /,
		);
		assert.doesNotMatch(body, /href="\/r\/external/);
	});
});

import assert from "node:assert";
import { describe, it } from "node:test";
import createIntegrityMiddleware from "./integrityMiddleware.js";

const url = "/_/immutable/workers/ds-copy-BB9ouxmT.js";
const hashes = { [url]: "sha384-abc" };

const render = async (middleware, html) => {
	const resolve = async (_event, { transformPageChunk } = {}) =>
		new Response(transformPageChunk?.({ html }) ?? html, {
			headers: { "Integrity-Policy": "blocked-destinations=(script)" },
		});
	const response = await middleware({ event: {}, resolve });
	return {
		html: await response.text(),
		policy: response.headers.get("Integrity-Policy"),
	};
};

describe("integrityMiddleware", () => {
	it("adds the hash to script tags", async () => {
		const { html } = await render(
			createIntegrityMiddleware(hashes),
			`<script src="${url}" type="module"></script>`,
		);
		assert.strictEqual(
			html,
			`<script src="${url}" integrity="sha384-abc" type="module"></script>`,
		);
	});

	it("adds the hash to every modulepreload link", async () => {
		const link = `<link rel="modulepreload" href="${url}"/>`;
		const { html } = await render(
			createIntegrityMiddleware(hashes),
			link + link,
		);
		const expected = `<link rel="modulepreload" href="${url}" integrity="sha384-abc"/>`;
		assert.strictEqual(html, expected + expected);
	});

	it("leaves tags without a known hash alone", async () => {
		const input =
			'<link rel="icon" href="/favicon.ico"><script type="application/ld+json">{}</script><link href="constructor">';
		const { html } = await render(createIntegrityMiddleware(hashes), input);
		assert.strictEqual(html, input);
	});

	it("keeps the policy when hashes exist", async () => {
		const { policy } = await render(createIntegrityMiddleware(hashes), "");
		assert.strictEqual(policy, "blocked-destinations=(script)");
	});

	it("drops the policy in dev, where vite serves unhashed modules", async () => {
		const { html, policy } = await render(
			createIntegrityMiddleware(undefined),
			"<p></p>",
		);
		assert.strictEqual(html, "<p></p>");
		assert.strictEqual(policy, null);
	});
});

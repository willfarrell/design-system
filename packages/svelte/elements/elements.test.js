import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import { page, render } from "../render.testutil.js";

const noticeUrl = (body) =>
	new URL(
		body.match(/href="([^"]*)"/)[1].replaceAll("&amp;", "&"),
		"http://localhost",
	);

const externalLinkContext = () =>
	new Map([["externalLinkPath", "/r/external"]]);

describe("video", () => {
	it("does not autoplay by default", async () => {
		const { body } = await render("./elements/video.svelte");
		assert.doesNotMatch(body, /autoplay/);
	});
});

describe("audio", () => {
	it("does not autoplay by default", async () => {
		const { body } = await render("./elements/audio.svelte");
		assert.doesNotMatch(body, /autoplay/);
	});
});

describe("a", () => {
	const path = "./elements/a.svelte";
	it("drops javascript: hrefs", async () => {
		const { body } = await render(path, { href: " Java\tScript:alert(1)" });
		assert.doesNotMatch(body, /href/);
	});
	it("drops data: hrefs", async () => {
		const { body } = await render(path, { href: "data:text/html,x" });
		assert.doesNotMatch(body, /href/);
	});
	for (const href of [
		"/path",
		"page?a=b:c",
		"#section",
		"http://example.org",
		"https://example.org",
		"mailto:a@example.org",
		"tel:+15555550100",
	]) {
		it(`keeps ${href}`, async () => {
			const { body } = await render(path, { href });
			assert.ok(body.includes(`href="${href}"`), body);
		});
	}
});

describe("area", () => {
	it("drops javascript: hrefs", async () => {
		const { body } = await render("./elements/area.svelte", {
			href: "javascript:alert(1)",
			alt: "x",
		});
		assert.doesNotMatch(body, /href/);
	});
});

describe("a with an external link path", () => {
	const path = "./elements/a.svelte";
	const newTab =
		'<a href="https://example.org" rel="noopener" target="_blank"><span class="visually-hidden">(opens in new tab)</span></a>';

	afterEach(() => {
		page.url = new URL("http://localhost/");
	});

	it("opens external links in a new tab without the context", async () => {
		const { body } = await render(path, { href: "https://example.org" });
		assert.strictEqual(body, newTab);
	});

	it("opens external links in a new tab when the context is empty", async () => {
		const { body } = await render(
			path,
			{ href: "https://example.org" },
			new Map([["externalLinkPath", ""]]),
		);
		assert.strictEqual(body, newTab);
	});

	it("routes external links through the path", async () => {
		page.url = new URL("http://localhost/demo/link?a=1#b");
		const { body } = await render(
			path,
			{ href: "https://example.org" },
			externalLinkContext(),
		);
		assert.strictEqual(
			body,
			'<a href="/r/external?url=https%3A%2F%2Fexample.org&amp;from=%2Fdemo%2Flink%3Fa%3D1" rel="external"></a>',
		);
		assert.doesNotMatch(body, /target|opens in new tab/);
	});

	it("appends external to a supplied rel and keeps a supplied target", async () => {
		const { body } = await render(
			path,
			{ href: "https://example.org", rel: "nofollow", target: "_blank" },
			externalLinkContext(),
		);
		assert.match(body, / rel="nofollow external" target="_blank"/);
	});

	it("does not repeat the external token", async () => {
		const { body } = await render(
			path,
			{ href: "https://example.org", rel: "external nofollow" },
			externalLinkContext(),
		);
		assert.match(body, / rel="external nofollow"/);
	});

	it("round-trips a url containing & and ?", async () => {
		const href = "https://example.org/a?b=1&c=2?d";
		const { body } = await render(path, { href }, externalLinkContext());
		const url = noticeUrl(body);
		assert.strictEqual(url.pathname, "/r/external");
		assert.strictEqual(url.searchParams.get("url"), href);
		assert.strictEqual(url.searchParams.get("from"), "/");
	});

	for (const href of ["/path", "#section", "http://example.org"]) {
		it(`leaves ${href} alone`, async () => {
			const { body } = await render(path, { href }, externalLinkContext());
			assert.strictEqual(body, `<a href="${href}"></a>`);
		});
	}
});

describe("area with an external link path", () => {
	const path = "./elements/area.svelte";
	const props = { href: "https://example.org", alt: "x" };
	const newTab =
		'<area href="https://example.org" alt="x" rel="noreferrer" target="_blank"/>';

	afterEach(() => {
		page.url = new URL("http://localhost/");
	});

	it("opens external links in a new tab without the context", async () => {
		const { body } = await render(path, props);
		assert.strictEqual(body, newTab);
	});

	it("opens external links in a new tab when the context is empty", async () => {
		const { body } = await render(
			path,
			props,
			new Map([["externalLinkPath", ""]]),
		);
		assert.strictEqual(body, newTab);
	});

	it("routes external links through the path", async () => {
		page.url = new URL("http://localhost/demo/link");
		const { body } = await render(path, props, externalLinkContext());
		assert.strictEqual(
			body,
			'<area href="/r/external?url=https%3A%2F%2Fexample.org&amp;from=%2Fdemo%2Flink" alt="x" rel="external"/>',
		);
	});
});

describe("iframe", () => {
	const path = "./elements/iframe.svelte";
	it("does not default to an empty title", async () => {
		const { body } = await render(path, { src: "/demo" });
		assert.doesNotMatch(body, /title=/);
	});
	it("renders the given title", async () => {
		const { body } = await render(path, { src: "/demo", title: "Demo" });
		assert.match(body, /title="Demo"/);
	});
	it("sandboxes by default", async () => {
		const { body } = await render(path, { src: "/demo", title: "Demo" });
		assert.match(body, /sandbox=""/);
	});
	it("lets consumers override sandbox", async () => {
		const { body } = await render(path, {
			src: "/demo",
			title: "Demo",
			sandbox: "allow-scripts",
		});
		assert.match(body, /sandbox="allow-scripts"/);
	});
});

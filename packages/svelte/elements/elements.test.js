import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import { page, render } from "../render.testutil.js";

const externalLinkContext = (sameSiteHosts) =>
	new Map([
		["externalLinkPath", "/r"],
		["externalLinkSameSiteHosts", sameSiteHosts],
	]);

const externalLinks = [
	["https://example.org", "/r/cross-origin/example.org/"],
	[
		"https://github.com/a%20b/c%2Fd/?q=x%26y#readme",
		"/r/cross-origin/github.com/a%20b/c%2Fd/?q=x%26y#readme",
	],
	[
		"https://example.org/a?b=1&c=2?d",
		"/r/cross-origin/example.org/a?b=1&c=2?d",
	],
	["https://www.example.com/a#b", "/r/same-origin/www.example.com/a#b"],
	["https://app.example.com/a", "/r/same-site/app.example.com/a"],
	["https://evil-app.example.com/", "/r/cross-origin/evil-app.example.com/"],
	[
		"https://app.example.com.evil.example/",
		"/r/cross-origin/app.example.com.evil.example/",
	],
];

const unroutableLinks = [
	"https://example.org/caf%E9",
	"https://example.org/__data.json",
	"https://example.org/x.html__data.json",
	"https://example.org/__route.js",
	"https://example.org/?x-sveltekit-foo=1",
	"https://user@example.org/",
	"https://[::1]/",
	"https://*.example.org/",
];

const escapeAttribute = (value) => value.replaceAll("&", "&amp;");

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

	for (const [href, expected] of externalLinks) {
		it(`routes ${href} through the path`, async () => {
			page.url = new URL("https://www.example.com/demo/link?a=1#b");
			const { body } = await render(
				path,
				{ href },
				externalLinkContext(["app.example.com"]),
			);
			assert.strictEqual(
				body,
				`<a href="${escapeAttribute(expected)}" rel="external"></a>`,
			);
		});
	}

	it("treats every other host as cross-origin without a same-site list", async () => {
		page.url = new URL("https://www.example.com/");
		const { body } = await render(
			path,
			{ href: "https://app.example.com/a" },
			externalLinkContext(),
		);
		assert.match(body, /href="\/r\/cross-origin\/app\.example\.com\/a"/);
	});

	for (const href of unroutableLinks) {
		it(`opens ${href} in a new tab because the path cannot carry it`, async () => {
			const { body } = await render(path, { href }, externalLinkContext());
			assert.strictEqual(
				body,
				`<a href="${href}" rel="noopener" target="_blank"><span class="visually-hidden">(opens in new tab)</span></a>`,
			);
		});
	}

	it("opens external links in a new tab when the page url is not known", async () => {
		page.url = undefined;
		const { body } = await render(
			path,
			{ href: "https://example.org" },
			externalLinkContext(),
		);
		assert.strictEqual(body, newTab);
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

	for (const [href, expected] of externalLinks) {
		it(`routes ${href} through the path`, async () => {
			page.url = new URL("https://www.example.com/demo/link?a=1#b");
			const { body } = await render(
				path,
				{ href, alt: "x" },
				externalLinkContext(["app.example.com"]),
			);
			assert.strictEqual(
				body,
				`<area href="${escapeAttribute(expected)}" alt="x" rel="external"/>`,
			);
		});
	}

	it("appends external to a supplied rel and does not repeat it", async () => {
		for (const [rel, expected] of [
			["nofollow", "nofollow external"],
			["external nofollow", "external nofollow"],
		]) {
			const { body } = await render(
				path,
				{ ...props, rel },
				externalLinkContext(),
			);
			assert.ok(body.includes(` rel="${expected}"`), body);
		}
	});

	for (const href of unroutableLinks) {
		it(`opens ${href} in a new tab because the path cannot carry it`, async () => {
			const { body } = await render(
				path,
				{ href, alt: "x" },
				externalLinkContext(),
			);
			assert.strictEqual(
				body,
				`<area href="${href}" alt="x" rel="noreferrer" target="_blank"/>`,
			);
		});
	}

	it("opens external links in a new tab when the page url is not known", async () => {
		page.url = undefined;
		const { body } = await render(path, props, externalLinkContext());
		assert.strictEqual(body, newTab);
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

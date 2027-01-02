import { expect, test } from "@playwright/test";
import {
	contrastTests,
	expectNoAxeViolations,
	hoverFocusContentTests,
	interactiveTests,
	mediaModeTests,
	viewportTests,
} from "./a11y.js";

const path = "/r/cross-origin/example.org/";
const allowlist = '(response-origin "https://example.org/*"); redirects=allow';

const demoExternalLink = async (page) => {
	await page.goto("/demo/link");
	const link = page.getByRole("link", { name: "link (external)" });
	await expect(link).toHaveAttribute("href", path);
	return link;
};

const continueLink = (page) =>
	page.getByRole("link", { name: "Continue to example.org" });

const backLink = (page) => page.locator("main a.back");

test("external links go through the notice page", async ({ page }) => {
	const link = await demoExternalLink(page);
	await expect(link).toHaveAttribute("rel", /(^|\s)external(\s|$)/);
	expect(await link.getAttribute("target")).toBeNull();
	await expect(link).not.toContainText("opens in new tab");
});

test("notice page allows the destination origin and does not redirect", async ({
	page,
	request,
}) => {
	const response = await request.get(path, { maxRedirects: 0 });
	expect(response.status()).toBe(200);
	const headers = response.headers();
	expect(headers["connection-allowlist"]).toBe(allowlist);
	expect(headers["x-robots-tag"]).toBe("noindex");
	expect(headers.location).toBeUndefined();
	expect(await response.text()).not.toMatch(/http-equiv\s*=\s*["']?refresh/i);

	await page.goto(path);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"You are leaving this site",
	);
	await expect(page.locator("main")).toContainText("https://example.org/");
	await expect(continueLink(page)).toHaveAttribute(
		"href",
		"https://example.org/",
	);
	await expect(backLink(page)).toHaveText("Back");
	await expect(backLink(page)).toHaveAttribute("href", "/");
});

for (const destination of [
	"example.org/docs",
	"example.org/docs/",
	"example.org/a%20b/c%2Fd/?q=x%26y",
	"example.org/100%25",
	"example.org/a//b",
	"example.org/app.js",
	"example.org/page.html",
	"example.org/s?u=https%3A%2F%2Fother.example%2Fp",
	"example.org/a/https://b.example/c",
	"example.org:8443/x",
]) {
	test(`notice page keeps ${destination} as it is`, async ({ request }) => {
		const response = await request.get(`/r/cross-origin/${destination}`, {
			maxRedirects: 0,
		});
		expect(response.status()).toBe(200);
		expect(await response.text()).toContain(
			`href="https://${destination}" class="button"`,
		);
	});
}

for (const pathname of ["/demo/link", "/a%2Fb/?q=x%26y", "//evil.example/"]) {
	test(`a same-origin link to ${pathname} redirects without a page`, async ({
		request,
		baseURL,
	}) => {
		const { host } = new URL(baseURL);
		const response = await request.get(`/r/same-origin/${host}${pathname}`, {
			maxRedirects: 0,
		});
		expect(response.status()).toBe(307);
		const headers = response.headers();
		expect(headers.location).toBe(`https://${host}${pathname}`);
		expect(headers["x-robots-tag"]).toBe("noindex");
		expect(await response.text()).toBe("");
	});
}

for (const [name, badPath] of [
	["a foreign host as same-origin", "/r/same-origin/example.org/"],
	["a host that is not listed as same-site", "/r/same-site/example.org/"],
	["an unknown class", "/r/other/example.org/"],
	["credentials", "/r/cross-origin/user:word@example.org/"],
	["encoded credentials", "/r/cross-origin/user%40example.org/"],
	["a pathname that does not decode", "/r/cross-origin/example.org/caf%E9"],
]) {
	test(`responds 400 for ${name}`, async ({ request }) => {
		const response = await request.get(badPath, { maxRedirects: 0 });
		expect(response.status()).toBe(400);
		expect(response.headers().location).toBeUndefined();
		expect(response.headers()["connection-allowlist"]).not.toBe(allowlist);
	});
}

test("responds 400 for this host as cross-origin", async ({
	request,
	baseURL,
}) => {
	const { host } = new URL(baseURL);
	const response = await request.get(`/r/cross-origin/${host}/`, {
		maxRedirects: 0,
	});
	expect(response.status()).toBe(400);
});

test("Continue gets the fragment that the server never sees", async ({
	page,
}) => {
	await page.goto(`${path}a?b=c#d%20e`);
	await expect(continueLink(page)).toHaveAttribute(
		"href",
		"https://example.org/a?b=c#d%20e",
	);
});

test("Back returns to the page that has the link", async ({ page }) => {
	await page.goto("/search?q=link");
	await page.goto(path);
	await backLink(page).click();
	await expect(page).toHaveURL("/search?q=link");
});

test("Back goes to the home page when there is no history", async ({
	page,
}) => {
	await page.addInitScript(() => {
		if (globalThis.navigation) {
			Object.defineProperty(navigation, "canGoBack", { value: false });
		}
		Object.defineProperty(history, "length", { value: 1 });
	});
	await page.goto(path);
	await backLink(page).click();
	await expect(page).toHaveURL("/");
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("Back and Continue are plain links", async ({ page }) => {
		await page.goto("/demo/link");
		await page.goto(`${path}a#b`);
		await expect(continueLink(page)).toHaveAttribute(
			"href",
			"https://example.org/a",
		);
		await backLink(page).click();
		await expect(page).toHaveURL("/");
	});
});

test("Continue navigates to the destination", async ({
	page,
	context,
	browserName,
}) => {
	test.skip(
		browserName !== "chromium",
		"Connection-Allowlist is enforced by Chromium only",
	);
	await context.route("https://example.org/**", (route) =>
		route.fulfill({
			contentType: "text/html",
			body: '<!doctype html><html lang="en"><title>Destination</title><h1>Destination</h1></html>',
		}),
	);
	await page.goto(path);
	const [destination] = await Promise.all([
		context.waitForEvent("page"),
		continueLink(page).click(),
	]);
	await destination.waitForURL("https://example.org/");
	await expect(destination.getByRole("heading", { level: 1 })).toHaveText(
		"Destination",
	);
});

test("WCAG 2.2 Level AAA — automated axe audit", async ({ page }) => {
	await page.goto(path);
	await page.waitForLoadState("domcontentloaded");
	await expectNoAxeViolations(page);
});

test("WCAG 2.2 AA 1.4.10 Reflow — a long destination wraps at 320px viewport", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 480 });
	await page.goto(
		`/r/cross-origin/${"a".repeat(60)}.example.org/${"b".repeat(200)}?c=${"d".repeat(200)}`,
	);
	await page.waitForLoadState("domcontentloaded");
	expect(
		await page.evaluate(
			() =>
				document.documentElement.scrollWidth -
				document.documentElement.clientWidth,
		),
	).toBeLessThanOrEqual(1);
});

mediaModeTests(test, path);
viewportTests(test, path);
interactiveTests(test, path);
contrastTests(test, path);
hoverFocusContentTests(test, path);

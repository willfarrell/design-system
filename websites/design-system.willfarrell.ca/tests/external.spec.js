import { expect, test } from "@playwright/test";
import {
	contrastTests,
	expectNoAxeViolations,
	hoverFocusContentTests,
	interactiveTests,
	mediaModeTests,
	viewportTests,
} from "./a11y.js";

const noticePath = (params) => `/r/external?${new URLSearchParams(params)}`;

const path = noticePath({ url: "https://example.org/", from: "/demo/link" });
const allowlist = '(response-origin "https://example.org/*"); redirects=allow';
const withCredentials = Object.assign(new URL("https://example.org/"), {
	username: "user",
	password: "word",
}).href;

const demoExternalLink = async (page) => {
	await page.goto("/demo/link");
	const link = page.getByRole("link", { name: "link (external)" });
	await expect(link).toHaveAttribute("href", /^\/r\/external\?url=/);
	return { link, href: await link.getAttribute("href") };
};

test("external links go through the notice page", async ({ page }) => {
	const { link } = await demoExternalLink(page);
	await expect(link).toHaveAttribute("rel", /(^|\s)external(\s|$)/);
	expect(await link.getAttribute("target")).toBeNull();
	await expect(link).not.toContainText("opens in new tab");
});

test("notice page allows the destination origin and does not redirect", async ({
	page,
	request,
}) => {
	const { href } = await demoExternalLink(page);
	const response = await request.get(href, { maxRedirects: 0 });
	expect(response.status()).toBe(200);
	const headers = response.headers();
	expect(headers["connection-allowlist"]).toBe(allowlist);
	expect(headers["x-robots-tag"]).toBe("noindex");
	expect(headers.location).toBeUndefined();
	expect(await response.text()).not.toMatch(/http-equiv\s*=\s*["']?refresh/i);

	await page.goto(href);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"You are leaving this site",
	);
	await expect(page.locator("main")).toContainText("https://example.org/");
	await expect(
		page.getByRole("link", { name: "Continue to example.org" }),
	).toHaveAttribute("href", "https://example.org/");
	const back = page.locator("main a.back");
	await expect(back).toHaveText("Back");
	await expect(back).toHaveAttribute("href", "/demo/link");
});

for (const [name, query] of [
	["no url", ""],
	["an http: url", `?${new URLSearchParams({ url: "http://example.org/" })}`],
	[
		"a url with credentials",
		`?${new URLSearchParams({ url: withCredentials })}`,
	],
]) {
	test(`notice page responds 400 for ${name}`, async ({ request }) => {
		const response = await request.get(`/r/external${query}`);
		expect(response.status()).toBe(400);
		expect(response.headers()["connection-allowlist"]).not.toBe(allowlist);
	});
}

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
		page.getByRole("link", { name: "Continue to example.org" }).click(),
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
		noticePath({
			url: `https://${"a".repeat(60)}.example.org/${"b".repeat(200)}?c=${"d".repeat(200)}`,
		}),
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

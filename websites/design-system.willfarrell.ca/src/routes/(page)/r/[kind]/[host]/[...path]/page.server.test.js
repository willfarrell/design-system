import { deepEqual, equal } from "node:assert/strict";
import { before, describe, mock, test } from "node:test";

const site = "https://www.example.com";

let load;
let trailingSlash;

before(async () => {
	mock.module("#scripts/pages.js", {
		exports: {
			externalLinkPath: "/r",
			externalLinkSameSiteHosts: ["app.example.com"],
		},
	});
	({ load, trailingSlash } = await import("./+page.server.js"));
});

const open = (path) => {
	const headers = {};
	const event = {
		url: new URL(site + path),
		setHeaders: (values) => Object.assign(headers, values),
	};
	try {
		return { data: load(event), headers };
	} catch (thrown) {
		return { thrown, headers };
	}
};

describe("external link load", () => {
	test("leaves the trailing slash of the destination alone", () => {
		equal(trailingSlash, "ignore");
	});

	test("shows a cross-origin link with the destination origin allowed", () => {
		deepEqual(open("/r/cross-origin/example.org/a%2Fb/?q=x%26y"), {
			data: {
				href: "https://example.org/a%2Fb/?q=x%26y",
				host: "example.org",
			},
			headers: {
				"Connection-Allowlist":
					'(response-origin "https://example.org/*"); redirects=allow',
				"X-Robots-Tag": "noindex",
			},
		});
	});

	test("leaves the caching of the notice page to the middleware", () => {
		const { data, headers } = open("/r/cross-origin/example.org/");
		equal(data.host, "example.org");
		equal("Cache-Control" in headers, false);
	});

	test("keeps a port in the origin and the host", () => {
		const { data, headers } = open("/r/cross-origin/example.org:8443/a");
		equal(
			headers["Connection-Allowlist"],
			'(response-origin "https://example.org:8443/*"); redirects=allow',
		);
		equal(data.host, "example.org:8443");
	});

	for (const [path, location] of [
		[
			"/r/same-origin/www.example.com/a%2Fb/?q=x%26y",
			"https://www.example.com/a%2Fb/?q=x%26y",
		],
		[
			"/r/same-site/app.example.com/a%2Fb/?q=x%26y",
			"https://app.example.com/a%2Fb/?q=x%26y",
		],
		[
			"/r/same-origin/www.example.com//evil.example/",
			"https://www.example.com//evil.example/",
		],
		[
			"/r/same-site/app.example.com//evil.example/",
			"https://app.example.com//evil.example/",
		],
		[
			"/r/same-origin/www.example.com/\\evil.example/",
			"https://www.example.com//evil.example/",
		],
	]) {
		test(`redirects ${path} to the absolute url`, () => {
			const { thrown, headers } = open(path);
			deepEqual([thrown.status, thrown.location], [307, location]);
			deepEqual(headers, {
				"Cache-Control": "no-store",
				"X-Robots-Tag": "noindex",
			});
		});
	}

	for (const path of [
		"/r/cross-origin/evil-app.example.com/",
		"/r/cross-origin/sub.app.example.com/",
		"/r/cross-origin/app.example.com.evil.example/",
		"/r/cross-origin/example.org//www.example.com/",
	]) {
		test(`never redirects ${path}`, () => {
			const { data, thrown } = open(path);
			equal(thrown, undefined);
			equal(data.href, `https://${path.slice("/r/cross-origin/".length)}`);
		});
	}

	for (const path of [
		"/r/same-origin/evil.example/",
		"/r/same-origin/app.example.com/",
		"/r/same-site/evil.example/",
		"/r/same-site/evil-app.example.com/",
		"/r/same-site/app.example.com.evil.example/",
		"/r/same-site/www.example.com/",
		"/r/cross-origin/www.example.com/",
		"/r/cross-origin/app.example.com/",
		"/r/cross-origin/user:word@example.org/",
		"/r/cross-origin/good.example%40evil.example/",
		"/r/cross-origin/example.org:443/",
		"/r/cross-origin/EVIL.example/",
		"/r/cross-origin/[::1]/",
		"/r/bogus/example.org/",
		"/r/cross%2Dorigin/example.org/",
	]) {
		test(`400s ${path} and is not stored`, () => {
			const { thrown, headers } = open(path);
			equal(thrown.status, 400);
			equal(thrown.location, undefined);
			deepEqual(headers, { "Cache-Control": "no-store" });
		});
	}
});

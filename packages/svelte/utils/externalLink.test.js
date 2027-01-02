import { deepEqual, equal } from "node:assert/strict";
import { describe, test } from "node:test";
import { build, classify, parse } from "./externalLink.js";

const path = "/r";
const siteHost = "www.example.com";
const sameSiteHosts = ["app.example.com"];
const options = { path, siteHost, sameSiteHosts };

const request = (pathname) => new URL(`https://${siteHost}${pathname}`);
const read = (pathname) => parse(request(pathname), { path, sameSiteHosts });

describe("externalLink classify", () => {
	for (const [host, expected] of [
		["www.example.com", "same-origin"],
		["app.example.com", "same-site"],
		["example.org", "cross-origin"],
		["example.com", "cross-origin"],
		["www.example.com:8443", "cross-origin"],
		["app.example.com:8443", "cross-origin"],
		["sub.app.example.com", "cross-origin"],
		["evil-app.example.com", "cross-origin"],
		["app.example.com.evil.example", "cross-origin"],
	]) {
		test(`${host} is ${expected}`, () => {
			equal(classify(host, siteHost, sameSiteHosts), expected);
		});
	}

	test("nothing is same-site without a list", () => {
		equal(classify("app.example.com", siteHost), "cross-origin");
		equal(classify("app.example.com", siteHost, []), "cross-origin");
	});

	test("a list that is a string never matches part of itself", () => {
		equal(classify("example.com", siteHost, "app.example.com"), "cross-origin");
	});
});

describe("externalLink build", () => {
	test("carries the destination raw", () => {
		equal(
			build("https://github.com/a%20b/c%2Fd/?q=x%26y#readme", options),
			"/r/cross-origin/github.com/a%20b/c%2Fd/?q=x%26y#readme",
		);
	});

	test("uses the class of the destination", () => {
		equal(
			build("https://www.example.com/a", options),
			"/r/same-origin/www.example.com/a",
		);
		equal(
			build("https://app.example.com/a", options),
			"/r/same-site/app.example.com/a",
		);
	});

	for (const [name, href] of [
		["a pathname that does not decode", "https://example.org/caf%E9"],
		["a kit data request", "https://example.org/__data.json"],
		["a kit data request below a page", "https://example.org/a/__data.json"],
		["a kit html data request", "https://example.org/x.html__data.json"],
		["a kit route request", "https://example.org/__route.js"],
		["a kit query key", "https://example.org/?a=1&x-sveltekit-foo=1"],
		["an encoded kit query key", "https://example.org/?%78-sveltekit-foo=1"],
		["a username", "https://user@example.org/"],
		["a password", "https://:word@example.org/"],
		["an IPv6 host", "https://[::1]/"],
		["a wildcard host", "https://*.example.org/"],
		["a quote in the host", 'https://exa"mple.org/'],
		["an http: url", "http://example.org/"],
		["a url that does not parse", "https://"],
	]) {
		test(`refuses ${name}`, () => {
			equal(build(href, options), undefined);
		});
	}

	test("refuses when the path or the site host is not known", () => {
		const href = "https://example.org/";
		equal(build(href, { siteHost }), undefined);
		equal(build(href, { path: "", siteHost }), undefined);
		equal(build(href, { path }), undefined);
		equal(build(href), undefined);
	});
});

describe("externalLink parse", () => {
	for (const href of [
		"https://example.org",
		"https://example.org/docs/",
		"https://example.org/docs",
		"https://example.org/a%20b",
		"https://example.org/a%2Fb",
		"https://example.org/a%23b",
		"https://example.org/a%3Fb",
		"https://example.org/100%25",
		"https://example.org/a%25E9",
		"https://example.org/a//b",
		"https://example.org/app.js",
		"https://example.org/page.html",
		"https://example.org/?q=x%26y&from=/z",
		"https://example.org/s?u=https%3A%2F%2Fother.example%2Fp",
		"https://example.org/s?q=a%20b+c&t=~'()*",
		"https://example.org/caf%C3%A9",
		"https://example.org:8443/x",
		"https://xn--bcher-kva.example/",
		"https://bücher.example/café",
		"https://example.org/wiki/Foo_(bar)",
		"https://example.org/@scope/pkg",
		"https://example.org/a/https://b.example/c",
		"https://github.com/a%20b/c%2Fd/?q=x%26y",
		"https://www.example.com/a%2Fb?x=/y",
		"https://www.example.com//evil.example/",
		"https://app.example.com/a%2Fb?x=/y",
	]) {
		test(`gets back ${href}`, () => {
			const { host, href: expected } = new URL(href);
			const { kind, destination } = read(build(href, options));
			equal(destination.href, expected);
			equal(kind, classify(host, siteHost, sameSiteHosts));
		});
	}

	test("reads a host without a trailing slash", () => {
		const { kind, destination } = read("/r/cross-origin/example.org");
		deepEqual(
			[kind, destination.href],
			["cross-origin", "https://example.org/"],
		);
	});

	for (const pathname of [
		"/r/same-origin/evil.example/",
		"/r/same-site/evil.example/",
		"/r/same-site/evil-app.example.com/",
		"/r/same-site/app.example.com.evil.example/",
		"/r/same-site/www.example.com/",
		"/r/same-origin/app.example.com/",
		"/r/cross-origin/www.example.com/",
		"/r/cross-origin/app.example.com/",
		"/r/cross-origin/good.example@evil.example/",
		"/r/cross-origin/good.example%2F@evil.example/",
		"/r/cross-origin/good.example%40evil.example/",
		"/r/cross-origin/good.example:443@evil.example/",
		"/r/cross-origin/user:word@evil.example/",
		"/r/cross-origin/EVIL.example/",
		"/r/cross-origin/evil%2Eexample/",
		"/r/cross-origin//x",
		"/r/cross-origin/",
		"/r/cross-origin",
		"/r/cross-originx",
		"/r/bogus/example.org/",
		"/r/cross%2Dorigin/example.org/",
		"/r/cross-origin/example.org:443/",
		"/r/cross-origin/example.org:99999/",
		"/r/cross-origin/example.org%5C@evil.example/",
		"/r/cross-origin/0x7f.1/",
		"/r/cross-origin/[::1]/",
		"/other/cross-origin/example.org/",
		"/",
	]) {
		test(`refuses ${pathname}`, () => {
			equal(read(pathname), undefined);
		});
	}
});

import assert from "node:assert";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import scriptIntegrity from "./scriptIntegrity.js";

const context = {
	error(message) {
		throw new Error(message);
	},
};
const source = "(function(){})();";
const script = { type: "asset", fileName: "_/immutable/workers/a.js", source };
const hook = () => ({
	type: "chunk",
	fileName: "entries/hooks.server.js",
	code: "const hashes = __SCRIPT_INTEGRITY__;",
});
const run = (bundle) =>
	scriptIntegrity().generateBundle.call(context, {}, bundle);

describe("scriptIntegrity", () => {
	it("defines the placeholder as undefined in dev only", () => {
		const { config } = scriptIntegrity();
		assert.deepStrictEqual(config({}, { command: "serve" }), {
			define: { __SCRIPT_INTEGRITY__: "undefined" },
		});
		assert.strictEqual(config({}, { command: "build" }), undefined);
	});

	it("only hashes in the ssr environment", () => {
		const plugin = scriptIntegrity();
		assert.strictEqual(plugin.applyToEnvironment({ name: "ssr" }), true);
		assert.strictEqual(plugin.applyToEnvironment({ name: "client" }), false);
	});

	it("replaces the placeholder with a sha384 hash per script asset", () => {
		const chunk = hook();
		const style = { type: "asset", fileName: "_/a.css", source: "a{}" };
		run({ a: script, b: chunk, c: style });
		const hashes = JSON.parse(chunk.code.slice("const hashes = ".length, -1));
		assert.deepStrictEqual(hashes, {
			"/_/immutable/workers/a.js": `sha384-${createHash("sha384").update(source).digest("base64")}`,
		});
	});

	it("fails the build when there is no script to hash", () => {
		assert.throws(() => run({ b: hook() }), /no script assets/);
	});

	it("fails the build when the placeholder is missing", () => {
		assert.throws(() => run({ a: script }), /placeholder/);
	});
});

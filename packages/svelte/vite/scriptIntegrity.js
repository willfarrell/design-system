import { createHash } from "node:crypto";

const placeholder = "__SCRIPT_INTEGRITY__";

const hash = (source) =>
	`sha384-${createHash("sha384").update(source).digest("base64")}`;

const scriptIntegrity = () => ({
	name: "script-integrity",
	config: (_config, { command }) =>
		command === "serve"
			? { define: { [placeholder]: "undefined" } }
			: undefined,
	enforce: "post",
	applyToEnvironment: ({ name }) => name === "ssr",
	generateBundle(_options, bundle) {
		const files = Object.values(bundle);
		const scripts = files.filter(
			({ type, fileName }) => type === "asset" && fileName.endsWith(".js"),
		);
		if (!scripts.length) this.error("no script assets to hash");

		const hashes = JSON.stringify(
			Object.fromEntries(
				scripts.map(({ fileName, source }) => [`/${fileName}`, hash(source)]),
			),
		);
		const chunks = files.filter(({ code }) => code?.includes(placeholder));
		if (!chunks.length) this.error(`${placeholder} placeholder not found`);
		for (const chunk of chunks) {
			chunk.code = chunk.code.replaceAll(placeholder, () => hashes);
		}
	},
});

export default scriptIntegrity;

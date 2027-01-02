const tag = /<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g;

const createIntegrityMiddleware = (hashes) => {
	const known = new Map(Object.entries(hashes ?? {}));
	const transformPageChunk = ({ html }) =>
		html.replace(tag, (match, url) =>
			known.has(url) ? `${match} integrity="${known.get(url)}"` : match,
		);

	return async ({ event, resolve }) => {
		const response = await resolve(event, { transformPageChunk });
		if (!hashes) response.headers.delete("Integrity-Policy");
		return response;
	};
};

export default createIntegrityMiddleware;

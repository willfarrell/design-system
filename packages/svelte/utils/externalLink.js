const hostPattern = /^[a-z\d._-]+(:\d+)?$/;
const requestPattern = /^([^/]*)\/([^/]*)(.*)$/;
const reservedPathPattern =
	/(\/__data\.json|\.html__data\.json|\/__route\.js)$/;
const reservedQueryPrefix = "x-sveltekit-";

const parseUrl = (value) => {
	try {
		return new URL(value);
	} catch {
		return undefined;
	}
};

const isDecodable = (pathname) => {
	try {
		decodeURI(pathname);
		return true;
	} catch {
		return false;
	}
};

const isAllowed = (url) =>
	url?.protocol === "https:" &&
	!url.username &&
	!url.password &&
	hostPattern.test(url.host);

const isRoutable = ({ pathname, searchParams }) =>
	isDecodable(pathname) &&
	!reservedPathPattern.test(pathname) &&
	![...searchParams.keys()].some((key) => key.startsWith(reservedQueryPrefix));

export const classify = (host, siteHost, sameSiteHosts) => {
	if (host === siteHost) return "same-origin";
	if (Array.isArray(sameSiteHosts) && sameSiteHosts.includes(host)) {
		return "same-site";
	}
	return "cross-origin";
};

export const build = (href, { path, siteHost, sameSiteHosts } = {}) => {
	if (typeof path !== "string" || !path || !siteHost) return undefined;
	const url = parseUrl(href);
	if (!isAllowed(url) || !isRoutable(url)) return undefined;
	const { host, pathname, search, hash } = url;
	const kind = classify(host, siteHost, sameSiteHosts);
	return `${path}/${kind}/${host}${pathname}${search}${hash}`;
};

export const parse = (url, { path, sameSiteHosts }) => {
	if (!url.pathname.startsWith(`${path}/`)) return undefined;
	const [, kind, host, pathname] =
		url.pathname.slice(path.length + 1).match(requestPattern) ?? [];
	if (!hostPattern.test(host ?? "")) return undefined;
	const destination = parseUrl(`https://${host}${pathname}${url.search}`);
	if (!isAllowed(destination) || destination.host !== host) return undefined;
	if (kind !== classify(host, url.host, sameSiteHosts)) return undefined;
	return { kind, destination };
};

const continueLink = document.querySelector("main a.button");
const backLink = document.querySelector("main a.back");

if (location.hash) continueLink.hash = location.hash;

const canGoBack = () => globalThis.navigation?.canGoBack ?? history.length > 1;

backLink.addEventListener("click", (event) => {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	if (!canGoBack()) return;
	event.preventDefault();
	history.back();
});

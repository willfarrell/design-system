<script>
import "#styles/above.css";
import { setContext } from "svelte";
import bootstrapUrl from "#scripts/bootstrap.js?worker&url";
import {
	externalLinkPath,
	externalLinkSameSiteHosts,
} from "#scripts/pages.js";
import belowStyles from "#styles/below.css?url";
import printStyles from "#styles/print.css?url";

const { children } = $props();

setContext("externalLinkPath", externalLinkPath);
setContext("externalLinkSameSiteHosts", externalLinkSameSiteHosts);
</script>

<svelte:head>
    <link rel="preload stylesheet" as="style" href="{belowStyles}" />
    <script type="module" src={bootstrapUrl}></script>
    <link rel="stylesheet" media="print" href="{printStyles}" />
</svelte:head>

{@render children?.()}

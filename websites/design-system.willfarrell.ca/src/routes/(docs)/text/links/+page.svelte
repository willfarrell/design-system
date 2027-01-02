<script>
import Codeblock from "@willfarrell-ds/svelte/components/Codeblock.svelte";
import DataTime from "@willfarrell-ds/svelte/components/DataTime.svelte";
import H1 from "@willfarrell-ds/svelte/components/Heading1.svelte";
import H2 from "@willfarrell-ds/svelte/components/Heading2.svelte";
import H3 from "@willfarrell-ds/svelte/components/Heading3.svelte";
import H4 from "@willfarrell-ds/svelte/components/Heading4.svelte";
import H5 from "@willfarrell-ds/svelte/components/Heading5.svelte";
import H6 from "@willfarrell-ds/svelte/components/Heading6.svelte";
import HSub from "@willfarrell-ds/svelte/components/HeadingSub.svelte";
import Image from "@willfarrell-ds/svelte/components/Image.svelte";
import LayoutTableOfContents from "@willfarrell-ds/svelte/components/LayoutTableOfContents.svelte";
import NavScrollspy from "@willfarrell-ds/svelte/components/NavScrollspy.svelte";
import A from "@willfarrell-ds/svelte/elements/a.svelte";
import Abbr from "@willfarrell-ds/svelte/elements/abbr.svelte";
import Address from "@willfarrell-ds/svelte/elements/address.svelte";
import B from "@willfarrell-ds/svelte/elements/b.svelte";
import Blockquote from "@willfarrell-ds/svelte/elements/blockquote.svelte";
import Button from "@willfarrell-ds/svelte/elements/button.svelte";
import Cite from "@willfarrell-ds/svelte/elements/cite.svelte";
import Code from "@willfarrell-ds/svelte/elements/code.svelte";
import Del from "@willfarrell-ds/svelte/elements/del.svelte";
import Details from "@willfarrell-ds/svelte/elements/details.svelte";
import Em from "@willfarrell-ds/svelte/elements/em.svelte";
import Footer from "@willfarrell-ds/svelte/elements/footer.svelte";
import Hgroup from "@willfarrell-ds/svelte/elements/hgroup.svelte";
import I from "@willfarrell-ds/svelte/elements/i.svelte";
import Img from "@willfarrell-ds/svelte/elements/img.svelte";
import Ins from "@willfarrell-ds/svelte/elements/ins.svelte";
import Kbd from "@willfarrell-ds/svelte/elements/kbd.svelte";
import Li from "@willfarrell-ds/svelte/elements/li.svelte";
import Mark from "@willfarrell-ds/svelte/elements/mark.svelte";
import Ol from "@willfarrell-ds/svelte/elements/ol.svelte";
import P from "@willfarrell-ds/svelte/elements/p.svelte";
import S from "@willfarrell-ds/svelte/elements/s.svelte";
import Section from "@willfarrell-ds/svelte/elements/section.svelte";
import Small from "@willfarrell-ds/svelte/elements/small.svelte";
import Strong from "@willfarrell-ds/svelte/elements/strong.svelte";
import Sub from "@willfarrell-ds/svelte/elements/sub.svelte";
import Summary from "@willfarrell-ds/svelte/elements/summary.svelte";
import Sup from "@willfarrell-ds/svelte/elements/sup.svelte";
import U from "@willfarrell-ds/svelte/elements/u.svelte";
import Ul from "@willfarrell-ds/svelte/elements/ul.svelte";
import Var from "@willfarrell-ds/svelte/elements/var.svelte";
import Snippet from "#components/Snippet.svelte";
import Variable from "#components/Variable.svelte";

const page = {
	group: "Text",
	title: "Links",
	update: "2025-05-01",
};

const externalLinkContext = `import { setContext } from "svelte";

setContext("externalLinkPath", "/r");
setContext("externalLinkSameSiteHosts", ["app.example.com"]);`;
</script>

<svelte:head>
	<title>{page.title} | {page.group} | Design System</title>
	<meta name="description" content="Links navigate the user to a new page or resource. Use anchor elements for navigation, never buttons or divs." />
</svelte:head>

<LayoutTableOfContents>
	{#snippet header()}
		<Hgroup>
			<HSub>{page.group}</HSub>
			<H1>{page.title}</H1>
			<HSub><Small>Published on <DataTime datetime={page.update} /></Small></HSub>
		</Hgroup>
	{/snippet}
	{#snippet aside()}
		<NavScrollspy>
			{#snippet children()}
				<Ol>
					<Li><A href="#description">Description</A></Li>
					<Li><A href="#example">Example</A></Li>
					<Li><A href="#example-button">Example (button)</A></Li>
					<Li><A href="#external-link-notice">External link notice</A></Li>
					<Li><A href="#accessibility">Accessibility</A></Li>
					<Li><A href="#references">References</A></Li>
					<Li><A href="#related">Related</A></Li>
					<Li><A href="#variables">Variables</A></Li>
				</Ol>
		{/snippet}

		</NavScrollspy>
	{/snippet}
	<Section>
		<H2 id="description">Description</H2>
		<P>Links navigate the user to a new page or resource. Use <Code>&lt;a href&gt;</Code> for navigation — never <Code>&lt;button&gt;</Code> or <Code>&lt;div&gt;</Code>. Links styled as buttons should still be anchor elements.</P>
	</Section>
	<Section>
		<H2 id="example">Example</H2>
		<Snippet example="link" />
	</Section>
	<Section>
		<H2 id="example-button">Example (button)</H2>
		<Snippet example="link-button" />
	</Section>
	<Section>
		<H2 id="external-link-notice">External link notice</H2>
		<P>When a layout sets the external link path in context, <Code>A</Code> and <Code>Area</Code> send <Code>https://</Code> links to that route instead of straight to the destination. The link gets <Code>rel="external"</Code> and opens in the same tab. Without the context, external links open in a new tab.</P>
		<P>To turn it on, set the context in the root layout.</P>
		<Codeblock language="js" code={externalLinkContext} />
		<P><Code>externalLinkSameSiteHosts</Code> lists the other hosts you run. Write each host in full, with its port if it has one. A subdomain of a listed host does not match. Leave the list out if you have no other hosts.</P>
		<P>The route carries the destination unchanged in its path. On this page, a link to <Code>https://example.org/a%20b?q=1#c</Code> becomes <Code>/r/cross-origin/example.org/a%20b?q=1#c</Code>. The segment after <Code>/r</Code> is the class of the link.</P>
		<Ul>
			<Li><Code>same-origin</Code> is a link to this site's own host.</Li>
			<Li><Code>same-site</Code> is a link to a host in the list.</Li>
			<Li><Code>cross-origin</Code> is a link to any other host.</Li>
		</Ul>
		<P>A path cannot carry every address. Links with credentials, an IPv6 host, a path that is not valid UTF-8, or a name that SvelteKit reserves, such as <Code>/__data.json</Code>, open in a new tab instead.</P>
		<P>The route must do the following.</P>
		<Ul>
			<Li>Read the raw <Code>url.pathname</Code> and <Code>url.search</Code>, because route parameters are already decoded.</Li>
			<Li>Accept only <Code>https:</Code> destinations without credentials.</Li>
			<Li>Work out the class itself, and respond with 400 when the path has a different one.</Li>
			<Li>Redirect same-origin and same-site links to the full address, without showing a page.</Li>
			<Li>Show a notice for cross-origin links, with the destination, a Continue link and a Back link. Never redirect them.</Li>
			<Li>Send a <Code>Connection-Allowlist</Code> header with the notice that allows only the destination origin.</Li>
		</Ul>
		<P>The <Code>parse</Code> function in <Code>@willfarrell-ds/svelte/utils/externalLink.js</Code> does the first three. This site's <Code>/r</Code> route is a working example. Its source is in <Code>src/routes/(page)/r/[kind]/[host]/[...path]</Code>. The links under References on this page go through it.</P>
	</Section>
	<Section>
		<H2 id="accessibility">Accessibility</H2>
		<Ul>
			<Li>Links must be underlined in body text. WCAG 1.4.1 requires visual distinction beyond color alone.</Li>
			<Li>Links activate on Enter; buttons activate on Enter and Space. Using the wrong element breaks keyboard expectations.</Li>
			<Li>Do not use <Code>aria-label</Code> on links — it is not translated by browser translation services and is ignored by read-aloud tools.</Li>
			<Li>Do not wrap <Code>&lt;figure&gt;</Code> elements in links or split link text across multiple elements.</Li>
			<Li>Use <Code>aria-current="page"</Code> on links matching the current page.</Li>
		</Ul>
	</Section>
	<Section>
		<H2 id="references">References</H2>
		<Ul>
			<Li><A href="https://adrianroselli.com/2016/06/on-link-underlines.html">On Link Underlines</A> — Adrian Roselli</Li>
			<Li><A href="https://adrianroselli.com/2016/01/links-buttons-submits-and-divs-oh-hell.html">Links, Buttons, Submits, and Divs, Oh Hell</A> — Adrian Roselli</Li>
			<Li><A href="https://adrianroselli.com/2023/08/styling-links-and-buttons.html">Styling Links and Buttons</A> — Adrian Roselli</Li>
			<Li><A href="https://adrianroselli.com/2026/01/barriers-from-links-with-aria.html">Barriers from Links with ARIA</A> — Adrian Roselli</Li>
		</Ul>
	</Section>
	<Section>
		<H2 id="related">Related</H2>
		<Ul>
			<Li><A href="/form/buttons">Buttons</A> — for in-page actions</Li>
			<Li><A href="/component/tag">Tag</A> — for category links</Li>
		</Ul>
	</Section>
	<Section>
		<H2 id="variables">Variables</H2>
		<P>None for links</P>
	</Section>
</LayoutTableOfContents>

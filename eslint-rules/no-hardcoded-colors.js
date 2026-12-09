// Fails any string that spells a colour. Colours are design tokens (PRD 7.2, FE-02): they live in
// src/styles/tokens.css (@vet/ui) and reach components as Tailwind names (bg-surface, text-brand) or var(--vet-*).
//
// Caught: hex values (#dc2626, bg-[#fff]), colour functions (rgb(), hsl(), oklch() ...), Tailwind
// palette classes (bg-red-600, text-zinc-500) and bg-white / text-black style classes.

const HEX = String.raw`(?:^|[^\w&])#[0-9a-fA-F]{3,8}\b`;
const COLOR_FUNCTION = String.raw`\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(`;
const PALETTE = String.raw`\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b`;
const WHITE_BLACK = String.raw`\b(?:bg|text|border|ring|fill|stroke|outline|divide|from|via|to|shadow|accent|caret|decoration)-(?:white|black)\b`;

// CSS colour names that people actually write; `transparent`, `currentColor` and `inherit` are not colours of their own.
const NAMED_COLORS =
	"red|white|black|blue|green|yellow|orange|purple|pink|gray|grey|silver|gold|brown|cyan|magenta|navy|teal|maroon|lime|olive|aqua|fuchsia|indigo|violet|crimson|coral|salmon|tomato|beige|ivory|khaki|lavender|plum|orchid|tan|turquoise|azure|skyblue|steelblue|darkred|darkblue|darkgreen|lightgray|lightgrey|darkgray|darkgrey|whitesmoke|firebrick";
const NAMED_ONLY = new RegExp(`^\\s*(?:${NAMED_COLORS})\\s*$`, "i");
// A colour name inside an arbitrary Tailwind value (text-[red]) or a CSS declaration (color: red).
const NAMED_IN_TEXT = new RegExp(
	`\\[\\s*(?:color:)?(?:${NAMED_COLORS})\\s*\\]|\\b(?:color|background|background-color|border-color|fill|stroke)\\s*:\\s*(?:${NAMED_COLORS})\\b`,
	"i"
);
const COLOR_PROPERTY = /color|background|fill|stroke|border|outline/i;

export const COLOR_PATTERN = new RegExp([HEX, COLOR_FUNCTION, PALETTE, WHITE_BLACK].join("|"));

/** @type {import('eslint').Rule.RuleModule} */
export const noHardcodedColors = {
	meta: {
		type: "problem",
		schema: [],
		messages: {
			color: 'Hard-coded colour "{{found}}". Use a design token: a Tailwind name (bg-surface, text-brand ...) or var(--vet-*); values live in src/styles/tokens.css of @vet/ui.',
		},
	},
	create(context) {
		const report = (node, found) =>
			context.report({ node, messageId: "color", data: { found: found.trim() } });
		const check = (node, text) => {
			const match = COLOR_PATTERN.exec(text) ?? NAMED_IN_TEXT.exec(text);
			if (match) report(node, match[0]);
		};
		return {
			Literal(node) {
				if (typeof node.value === "string") check(node, node.value);
			},
			TemplateElement(node) {
				check(node, node.value.raw);
			},
			// style={{ color: 'red' }}: a bare name is only a colour under a colour-like key.
			Property(node) {
				const key = node.key.name ?? node.key.value;
				const value = node.value;
				if (
					typeof key === "string" &&
					COLOR_PROPERTY.test(key) &&
					value.type === "Literal" &&
					typeof value.value === "string" &&
					NAMED_ONLY.test(value.value)
				) {
					report(value, value.value);
				}
			},
		};
	},
};

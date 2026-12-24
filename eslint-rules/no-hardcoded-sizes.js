// Fails a font size, a spacing step, a height, a radius or a shadow written as a value instead of a design token
// (VET Workspace design system v1.0). The values live in src/styles/tokens.css (@vet/ui) and reach components as
// Tailwind names: text-xs … text-metric, p-1 … p-12, h-control / h-row / h-table-header, rounded-sm / md / icon / lg,
// shadow-sm / md / dropdown / modal; or as var(--vet-*).
//
// Caught: text-[13px], leading-[18px], p-[18px], gap-[3px], h-[30px], size-[7px], rounded-[6px], shadow-[0_8px_24px_…],
// classes off the scale that Tailwind no longer builds (text-2xl, rounded-xl, shadow-lg), and in a `style={{…}}`
// fontSize / lineHeight / padding / margin / gap / borderRadius / boxShadow written as a number or a px value.
// Widths (w-[150px]) and positions (top-[48px]) are layout, not tokens, and pass.

const NUM = String.raw`-?\d+(?:\.\d+)?(?:px|rem|em)`;
const SIDE = String.raw`(?:-(?:t|r|b|l|s|e|tl|tr|br|bl|ss|se|es|ee))?`;
const ARBITRARY = [
	String.raw`(?<![\w-])(?:text|leading)-\[${NUM}\]`,
	String.raw`(?<![\w-])-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy])-\[${NUM}\]`,
	String.raw`(?<![\w-])(?:h|min-h|max-h|size)-\[${NUM}\]`,
	String.raw`(?<![\w-])rounded${SIDE}-\[${NUM}\]`,
	String.raw`(?<![\w-])shadow-\[(?!inset_)[^\]\s]*\d+px_-?\d+px_\d+px`,
	String.raw`(?<![\w-])shadow-\[[^\]\s]*(?:rgba?\(|#[0-9a-fA-F]{3})`,
];
const OFF_SCALE = String.raw`(?<![\w-])(?:text-(?:2xl|3xl|4xl|5xl|6xl)|rounded${SIDE}-(?:xs|xl|2xl|3xl|4xl)|shadow-(?:2xs|xs|lg|xl|2xl|inner))(?![\w-])`;

export const SIZE_PATTERN = new RegExp([...ARBITRARY, OFF_SCALE].join("|"));

// A CSS declaration with a raw size (stylesheets other than tokens.css). `box-shadow` only when it has a blur: an inset
// line (`inset 3px 0 0 var(--vet-gold)`) is a border, not a shadow token.
export const CSS_SIZE_PATTERN =
	/(?:^|[;{\s])(?:font-size|line-height|padding(?:-[a-z]+)?|margin(?:-[a-z]+)?|gap|row-gap|column-gap|border-radius)\s*:\s*[^;{}]*\b\d+(?:\.\d+)?(?:px|rem)\b|(?:^|[;{\s])box-shadow\s*:\s*[^;{}]*-?\d+px\s+-?\d+px\s+\d+px/;

const STYLE_KEYS = /^(?:fontSize|lineHeight|padding\w*|margin\w*|gap|rowGap|columnGap|borderRadius\w*|boxShadow)$/;

const isStyleObject = (node) => {
	const object = node.parent;
	const container = object?.parent;
	const attribute = container?.parent;
	return (
		object?.type === "ObjectExpression" &&
		container?.type === "JSXExpressionContainer" &&
		attribute?.type === "JSXAttribute" &&
		attribute.name?.name === "style"
	);
};

/** @type {import('eslint').Rule.RuleModule} */
export const noHardcodedSizes = {
	meta: {
		type: "problem",
		schema: [],
		messages: {
			size: 'Hard-coded size "{{found}}". Use a design token: text-xs … text-metric, p-1 … p-12, h-control, rounded-md, shadow-dropdown … or var(--vet-*); values live in src/styles/tokens.css of @vet/ui.',
		},
	},
	create(context) {
		const report = (node, found) => context.report({ node, messageId: "size", data: { found: found.trim() } });
		const check = (node, text) => {
			const match = SIZE_PATTERN.exec(text);
			if (match) report(node, match[0]);
		};
		return {
			Literal(node) {
				if (typeof node.value === "string") check(node, node.value);
			},
			TemplateElement(node) {
				check(node, node.value.raw);
			},
			Property(node) {
				if (!isStyleObject(node)) return;
				const key = node.key.name ?? node.key.value;
				if (typeof key !== "string" || !STYLE_KEYS.test(key)) return;
				const value = node.value;
				if (value.type === "Literal") {
					if (typeof value.value === "number" && value.value !== 0) report(value, `${key}: ${value.value}`);
					else if (typeof value.value === "string" && /\d+(?:\.\d+)?(?:px|rem)/.test(value.value) && !/var\(/.test(value.value))
						report(value, `${key}: ${value.value}`);
				}
			},
		};
	},
};

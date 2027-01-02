// Fails an element drawn by hand where @vet/ui has the part: a raw <button>, <input>, <select>, <textarea> or <table>, a card written as
// a rounded box with a line, and a tab list or a dialog made of plain elements.
//
// Passes: an element that takes its look from a class function of the set (`className={tabClass(on)}`, also inside `cn()`), a file input
// (the browser draws it, a `Button` opens it), and a hidden input.
// What has to stay is a line of its own with the reason:
//   // eslint-disable-next-line vet/no-raw-elements -- <why no part of the set fits>

const PARTS = {
	button: "Button, or Press for a row, a card or words that open something",
	select: "Select or Combobox",
	textarea: "Textarea",
	table: "DataTable, CompactTable, or Table for cells laid out by the screen",
};
const LOOKS = new Set(["tabClass", "tabBarClass", "chipClass", "trayItemClass", "bottomEntryClass", "optionClass", "controlClass", "buttonClass"]);
const ROLES = { tab: "Tabs", tablist: "Tabs", dialog: "Dialog", alertdialog: "Dialog" };
// A card or a box drawn by hand: round corners with a line of its own, in one class string. A dashed line (an empty place, a place
// to drop a file) passes.
const CARD = /^(?!.*(?<![\w-])border-dashed(?![\w-]))(?=.*(?<![\w:-])rounded-(?:card(?![\w-])|(?:sm|md|lg|icon|control)(?![\w-])(?=.*(?<![\w:-])border-(?:line(?:-strong|-control)?|divider)(?![\w-]))|(?:sm|md|lg|icon|control)(?![\w-])(?<=(?<![\w:-])border-(?:line(?:-strong|-control)?|divider)(?![\w-]).*)))(?=.*(?<![\w:-])border(?![\w-]))/s;

const attribute = (node, name) => node.attributes.find((entry) => entry.type === "JSXAttribute" && entry.name.name === name);

/** The text of an attribute written as a plain string, else undefined. */
const text = (entry) => {
	const value = entry?.value?.type === "JSXExpressionContainer" ? entry.value.expression : entry?.value;
	return value?.type === "Literal" && typeof value.value === "string" ? value.value : undefined;
};

/** Whether an expression of a className calls or names one of the looks of the set. */
function takesLook(node) {
	if (!node) return false;
	switch (node.type) {
		case "JSXExpressionContainer":
			return takesLook(node.expression);
		case "Identifier":
			return LOOKS.has(node.name);
		case "CallExpression":
			return takesLook(node.callee) || node.arguments.some(takesLook);
		case "ConditionalExpression":
			return takesLook(node.consequent) && takesLook(node.alternate);
		case "TemplateLiteral":
			return node.expressions.some(takesLook);
		default:
			return false;
	}
}

/** @type {import('eslint').Rule.RuleModule} */
export const noRawElements = {
	meta: {
		type: "problem",
		schema: [],
		messages: {
			raw: "<{{name}}> drawn by hand. Use {{part}} of @vet/ui.",
			role: 'role="{{name}}" on a plain element. Use {{part}} of @vet/ui.',
			card: "A box drawn by hand (round corners with a line). Use Card of @vet/ui or the class vet-card, vet-inset for a flat box inside a card or a dialog, vet-float for what opens over the page, vet-picture round a picture.",
		},
	},
	create(context) {
		const card = (node, value) => {
			if (CARD.test(value)) context.report({ node, messageId: "card" });
		};
		return {
			JSXOpeningElement(node) {
				if (node.name.type !== "JSXIdentifier") return;
				const name = node.name.name;
				const look = takesLook(attribute(node, "className")?.value);
				if (!look) {
					if (name === "input") {
						const type = text(attribute(node, "type"));
						if (type !== "file" && type !== "hidden") {
							const part = type === "checkbox" || type === "radio" ? "Checkbox, Radio, Option or Tick" : "Input";
							context.report({ node, messageId: "raw", data: { name, part } });
						}
					} else if (Object.hasOwn(PARTS, name)) context.report({ node, messageId: "raw", data: { name, part: PARTS[name] } });
				}
				const role = text(attribute(node, "role"));
				if (/^[a-z]/.test(name) && role && Object.hasOwn(ROLES, role) && !look)
					context.report({ node, messageId: "role", data: { name: role, part: ROLES[role] } });
			},
			Literal(node) {
				if (typeof node.value === "string") card(node, node.value);
			},
			TemplateElement(node) {
				card(node, node.value.raw);
			},
		};
	},
};

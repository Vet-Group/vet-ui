import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";
import { noHardcodedColors } from "./eslint-rules/no-hardcoded-colors.js";
import { noHardcodedSizes } from "./eslint-rules/no-hardcoded-sizes.js";

export default tseslint.config(
	{ ignores: ["node_modules", "dist"] },
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		files: ["src/**/*.{ts,tsx}", "sample/**/*.{ts,tsx}"],
		languageOptions: { ecmaVersion: 2023, globals: globals.browser },
		plugins: { vet: { rules: { "no-hardcoded-colors": noHardcodedColors, "no-hardcoded-sizes": noHardcodedSizes } } },
		extends: [reactHooks.configs.flat.recommended],
		rules: {
			// FE-02: colours come from tokens.css only.
			"vet/no-hardcoded-colors": "error",
			// Sizes, radii and shadows come from tokens.css too (VET Workspace design system v1.0).
			"vet/no-hardcoded-sizes": "error",
		},
	},
	{
		files: ["*.config.{js,ts}", "eslint-rules/**/*.js", "scripts/**/*.mjs", "sample/**/*.mjs", "test/**/*.ts"],
		languageOptions: { globals: globals.node },
	},
	{
		// Test fixtures contain colour strings on purpose, to prove the rule catches them.
		files: ["src/**/*.test.ts"],
		rules: { "vet/no-hardcoded-colors": "off", "vet/no-hardcoded-sizes": "off" },
	}
);

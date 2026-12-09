import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";
import { noHardcodedColors } from "./eslint-rules/no-hardcoded-colors.js";

export default tseslint.config(
	{ ignores: ["node_modules", "dist"] },
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		files: ["src/**/*.{ts,tsx}"],
		languageOptions: { ecmaVersion: 2023, globals: globals.browser },
		plugins: { vet: { rules: { "no-hardcoded-colors": noHardcodedColors } } },
		extends: [reactHooks.configs.flat.recommended],
		rules: {
			// FE-02: colours come from tokens.css only.
			"vet/no-hardcoded-colors": "error",
		},
	},
	{
		files: ["*.config.{js,ts}", "eslint-rules/**/*.js", "scripts/**/*.mjs", "test/**/*.ts"],
		languageOptions: { globals: globals.node },
	},
	{
		// Test fixtures contain colour strings on purpose, to prove the rule catches them.
		files: ["src/**/*.test.ts"],
		rules: { "vet/no-hardcoded-colors": "off" },
	}
);

import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
import ts from "typescript";

const pageMetadataPlugin = () => ({
	name: "moodmark-page-metadata",
	enforce: "pre" as const,
	transform(code: string, id: string) {
		if (!id.includes("?page-meta")) return;

		const source = ts.createSourceFile(
			id,
			code,
			ts.ScriptTarget.Latest,
			true,
			ts.ScriptKind.TSX,
		);
		const declaration = source.statements.find(
			(statement): statement is ts.VariableStatement =>
				ts.isVariableStatement(statement) &&
				statement.modifiers?.some(
					(modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
				) === true &&
				statement.declarationList.declarations.some(
					(item) => ts.isIdentifier(item.name) && item.name.text === "page",
				),
		);
		const page = declaration?.declarationList.declarations.find(
			(item) => ts.isIdentifier(item.name) && item.name.text === "page",
		);

		if (!page?.initializer) {
			throw new Error(`Page "${id}" must export page metadata.`);
		}

		return `export const page = ${page.initializer.getText(source)};`;
	},
});

// See https://wxt.dev/api/config.html
export default defineConfig({
	modules: ["@wxt-dev/module-react", "@wxt-dev/auto-icons"],
	srcDir: "src",
	autoIcons: {
		baseIconPath: "assets/icon.svg",
		developmentIndicator: false,
	},
	vite: () => ({
		plugins: [pageMetadataPlugin(), tailwindcss()],
	}),
	manifest: {
		permissions: [
			"storage",
			"tabs",
			"declarativeNetRequest",
			"declarativeNetRequestWithHostAccess",
			"declarativeNetRequestFeedback",
		],
		host_permissions: ["https://*/*", "<all_urls>"],
		web_accessible_resources: [
			{
				resources: ["icon.png", "icon_marked.png"],
				matches: ["<all_urls>"],
			},
		],
	},
});

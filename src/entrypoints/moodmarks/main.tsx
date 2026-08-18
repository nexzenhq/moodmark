import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { ThemeProvider } from "@/hooks/use-theme";
import { PageProvider } from "@/hooks/use-page";
import "@/styles/globals.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
	<React.StrictMode>
		<ThemeProvider>
			<PageProvider>
				<App />
			</PageProvider>
		</ThemeProvider>
	</React.StrictMode>,
);

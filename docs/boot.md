# Application boot

The moodmarks page, popup, and options page use the same startup pattern:

1. Their HTML contains a hidden static fallback.
2. `main.tsx` imports `App` normally and calls `mountApp(App)`.
3. React replaces the fallback and `ErrorBoundary` handles render-time errors.

The fallback becomes visible after two seconds only when JavaScript fails before
React mounts. This includes module-linking errors such as importing a named
export that no longer exists. It intentionally shows generic recovery guidance;
the browser console remains the source of the exact error and stack.

`mountApp` belongs to the boot layer and provides the shared React providers.
Keep entrypoint-specific startup work in each `main.tsx` before calling it.

### Files used for error handling

1. `public/boot-fallback.css`
2. `src/components/error-boundary.tsx`
3. `src/lib/mount-app.tsx`

### Old main.tsx

```ts
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { ThemeProvider } from "@/hooks/use-theme";
import { startPageSync } from "@/stores/page"; //only for /moodmarks
import "@/styles/globals.css";

startPageSync(); //only for /moodmarks

ReactDOM.createRoot(document.getElementById("root")!).render(
	<React.StrictMode>
		<ThemeProvider>
			<App />
		</ThemeProvider>
	</React.StrictMode>,
);
```

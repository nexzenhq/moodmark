import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "@/hooks/use-theme";
import { ErrorBoundary } from "@/components/error-boundary";

export const mountApp = (App: React.ComponentType) => {
  const rootEl = document.getElementById("root");
  if (!rootEl) throw new Error("Missing #root");

  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <ErrorBoundary>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </ErrorBoundary>
    </React.StrictMode>,
  );
};

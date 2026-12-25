import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@/lib/ui";
import "@/index.css";
import App from "@/App";
import { ThemeProvider } from "@/context/ThemeContext";
import { startAutoUpdate } from "@/lib/autoUpdate";

startAutoUpdate();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>
);
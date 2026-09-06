import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Only the weights used almost everywhere (Header, buttons, body text,
// headings) are loaded globally, up front — every page needs these, so
// there's nothing to gain by deferring them. Weights used by only one or
// two routes (300: Home's LifeAndInfo + Contacts; 500: About/Category hero)
// are imported directly in those components instead, so route-based code
// splitting (see App.tsx) keeps them out of every other page's critical
// render path — e.g. the Products/Order/Account pages never needed weight
// 500 at all, but used to fetch it anyway just because Home and About did.
import "@fontsource/comfortaa/400.css";
import "@fontsource/comfortaa/600.css";
import "@fontsource/comfortaa/700.css";
import "./index.css";

import theme from "./theme/theme";
import App from "./App";
import { CartProvider } from "./cart/CartContext";
import { AuthProvider } from "./auth/AuthContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Default (retry: 3 + exponential backoff) means a blocked/failing
      // request keeps the whole section stuck in its skeleton state for
      // 7-10+ seconds, which reads as the page freezing. Fail fast instead.
      retry: 1,
      retryDelay: 1000,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <AuthProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);

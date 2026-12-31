"use client";

// The Material Design look of the whole app. Almost everything is the Material UI default.

import CssBaseline from "@mui/material/CssBaseline";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import type { ReactNode } from "react";

const theme = createTheme({
  palette: { background: { default: "#f5f7fa" } },
  typography: {
    fontFamily: "var(--font-roboto), Arial, sans-serif",
    h1: { fontSize: "1.75rem", fontWeight: 500 },
    h2: { fontSize: "1.25rem", fontWeight: 500 },
    h3: { fontSize: "1rem", fontWeight: 500 },
    button: { textTransform: "none" },
  },
  components: {
    MuiCard: { defaultProps: { variant: "outlined" } },
    MuiButton: { defaultProps: { disableElevation: true } },
  },
});

export function AppTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

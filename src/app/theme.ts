"use client";

import { Button, createTheme } from "@mantine/core";

export const theme = createTheme({
  primaryColor: "tiger",
  primaryShade: 5,
  colors: {
    tiger: [
      "#fff8eb",
      "#ffedcc",
      "#ffda99",
      "#ffc666",
      "#ffb333",
      "#ff9d00",
      "#d68100",
      "#ad6700",
      "#854f00",
      "#5c3600",
    ],
    gray: [
      "#f8fafc",
      "#f1f5f9",
      "#e2e8f0",
      "#cbd5e1",
      "#94a3b8",
      "#64748b",
      "#475569",
      "#334155",
      "#1e293b",
      "#0f172a",
    ],
  },
  fontFamily: "'Inter Variable', Inter, system-ui, sans-serif",
  headings: {
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif",
    fontWeight: "700",
  },
  defaultRadius: "md",
  radius: { xs: "4px", sm: "6px", md: "8px", lg: "12px", xl: "20px" },
  black: "#0f172a",
  components: {
    Button: Button.extend({
      defaultProps: { radius: "sm" },
      styles: (_, props) => ({
        root: {
          fontWeight: 600,
          ...(props.variant === "filled" || !props.variant
            ? { color: "#0f172a" }
            : {}),
        },
      }),
    }),
  },
});

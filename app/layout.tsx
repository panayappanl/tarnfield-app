import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { AppTheme } from "./theme";
import { TopBar } from "./ui/top-bar";

const roboto = Roboto({ variable: "--font-roboto", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Tarnfield Submissions",
  description: "Insurance requests from brokers, read by AI agents and decided by people.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={roboto.variable}>
      <body>
        <AppRouterCacheProvider>
          <AppTheme>
            <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
              <TopBar />
              <Container component="main" maxWidth="md" sx={{ flex: 1, py: 4 }}>
                {children}
              </Container>
              <Typography component="footer" variant="body2" align="center" sx={{ p: 2, color: "text.secondary" }}>
                Demo: sample data and stand-in systems. Do not upload real customer papers.
              </Typography>
            </Box>
          </AppTheme>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

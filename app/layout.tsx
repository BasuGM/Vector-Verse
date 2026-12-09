import type { Metadata } from "next";
import "@fontsource-variable/source-sans-3";
import "@fontsource-variable/source-code-pro";
import { WorkspaceAppearance } from "@/components/appearance";
import { themeBootstrap } from "@/lib/workspace-storage";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VectorVerse", template: "%s · VectorVerse" },
  description: "Explore the geometry of meaning with real local embeddings.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head>
    <body><WorkspaceAppearance />{children}</body></html>;
}

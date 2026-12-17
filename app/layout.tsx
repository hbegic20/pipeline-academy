import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorker from "@/components/shell/ServiceWorker";

export const metadata: Metadata = {
  title: "StackQuest",
  description: "Learn how software systems work by watching them run in 3D.",
  appleWebApp: { capable: true, title: "StackQuest", statusBarStyle: "black-translucent" },
  icons: { apple: "/pwa-icon/192" },
};

export const viewport: Viewport = { themeColor: "#0e1620", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;600;700&family=JetBrains+Mono:wght@400;600&display=swap"
        />
      </head>
      <body className="min-h-full">{children}<ServiceWorker /></body>
    </html>
  );
}

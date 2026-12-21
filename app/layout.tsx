import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaServiceWorker } from "@/components/pwa-provider";

export const metadata: Metadata = {
  title: "Atmosphere — Weather Forecast",
  description:
    "Modern weather dashboard featuring real-time conditions, hourly outlook, 5-day forecast, and geolocation.",
  authors: [{ name: "ABDULRAHAMAN KEHINDE" }],
  creator: "ABDULRAHAMAN KEHINDE",
  applicationName: "Atmosphere",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Atmosphere",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-slate-950 text-white selection:bg-sky-500/30 selection:text-sky-100">
        <PwaServiceWorker />
        {children}
      </body>
    </html>
  );
}

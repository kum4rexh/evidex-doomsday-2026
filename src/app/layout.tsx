import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evidex — #04, The Stark Files · Team Kinetix",
  description:
    "DOOMSDAY 2026 · Track 04 (The Stark Files) · AI-powered crisis document intelligence, timeline extraction, and contradiction detection.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat+Brush&family=JetBrains+Mono:wght@400;500;600&family=Mona+Sans:ital,wdth,wght@0,75..125,200..900;1,75..125,200..900&family=Playfair+Display:ital,wght@0,400..600;1,400..600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f6f3ec] text-[#0e0f13]">{children}</body>
    </html>
  );
}

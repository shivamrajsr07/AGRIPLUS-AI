import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgriPulse AI",
  description: "AI-powered crop disease and market intelligence platform",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

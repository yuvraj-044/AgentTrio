import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Agent Trio — AI Event Planner",
  description:
    "Collaborative multi-agent event planning powered by Gemini and Groq with deterministic budget and schedule checks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F0E6] text-[#24231F] antialiased">{children}</body>
    </html>
  );
}

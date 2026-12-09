import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Agent Trio — AI Event Planner",
  description: "Turn your event idea into a thoughtful, practical plan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

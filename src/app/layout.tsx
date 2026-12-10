import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady: turn a vague request into an honest brief",
  description:
    "Paste a client's message. See what they actually asked for, what's still vague, and what nobody has decided yet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

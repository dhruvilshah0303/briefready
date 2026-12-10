import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady: turn a vague request into an honest brief",
  description:
    "Paste a client's message. See what they actually asked for, what's still vague, and what nobody has decided yet.",
  openGraph: {
    title: "BriefReady",
    description: "Turn a vague project request into an honest, editable brief. Quote it or ask it.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0f4f4c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div id="main">{children}</div>
      </body>
    </html>
  );
}

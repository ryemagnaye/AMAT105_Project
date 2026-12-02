import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "lu. — Interactive LU Decomposition Calculator",
  description:
    "Break it down. Solve it simply. An interactive numerical computation workspace for understanding and solving LU decomposition (Institute of Computer Science, UPLB).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}

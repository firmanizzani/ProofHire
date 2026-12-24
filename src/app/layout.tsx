import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProofHire",
  description:
    "Platform seleksi kandidat berbasis tantangan dan karya nyata.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-surface text-ink">
        {children}
      </body>
    </html>
  );
}

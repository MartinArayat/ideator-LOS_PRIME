import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "casAIdea",
  description: "Convierte una idea en una especificación técnica lista para implementar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* La altura la fija el marco y nadie la desborda: cada zona decide
          qué parte de ella scrollea. Sin esto, una conversación larga
          arrastra la barra y el formulario fuera de la vista. */}
      <body className="flex h-dvh flex-col overflow-hidden">{children}</body>
    </html>
  );
}

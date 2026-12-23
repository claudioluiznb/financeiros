import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fontes servidas do próprio repositório (Red Hat, licença OFL), sem depender do Google no build.
const titulo = localFont({ src: "./fontes/red-hat-display.woff2", weight: "300 900", variable: "--font-titulo", display: "swap" });
const texto = localFont({ src: "./fontes/red-hat-text.woff2", weight: "300 700", variable: "--font-texto", display: "swap" });

export const metadata: Metadata = {
  title: "Financeiro 3 em 1",
  description: "TedPay, CLTECH e Pessoal",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import "./globals.css";

const titulo = Red_Hat_Display({ subsets: ["latin"], weight: ["500", "800"], variable: "--font-titulo" });
const texto = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-texto" });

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

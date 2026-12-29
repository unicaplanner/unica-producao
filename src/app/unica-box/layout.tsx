import type { Metadata } from "next";
import { Baskervville, Open_Sans } from "next/font/google";
import "./unica-box.css";

// Fontes do design system da marca (MKT IA UP/marca/DESIGN.md): Baskervville
// nos titulos e Open Sans no resto.
const serif = Baskervville({
  variable: "--ub-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const text = Open_Sans({
  variable: "--ub-text",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Unica Box — uma surpresa única todos os meses",
  description:
    "A assinatura da Unica Planner, edição 2027. Escolha o seu formato e receba uma surpresa única todos os meses.",
  openGraph: {
    title: "Unica Box — Edição 2027",
    description: "Uma surpresa única todos os meses, direto da Unica Planner.",
    locale: "pt_BR",
    type: "website",
  },
};

export default function UnicaBoxLayout({ children }: LayoutProps<"/unica-box">) {
  return <div className={`ub ${serif.variable} ${text.variable}`}>{children}</div>;
}

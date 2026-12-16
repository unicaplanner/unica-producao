"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

type Papel = "A5" | "A6";

// O mesmo template nos dois tamanhos: no A6 a folha encolhe um pouco a letra e
// o texto se reacomoda na largura menor. Vem depois do estilo do layout, entao
// vale por cima do @page A5. O A6 vai em milimetros porque o navegador nao
// conhece "A6" como nome de papel.
const CSS_A6 = `
  @page { size: 105mm 148mm; margin: 5mm; }
  .folha { zoom: 0.85; max-width: calc(105mm / 0.85); padding: calc(5mm / 0.85); }
  @media print { .folha { max-width: none; padding: 0; } }
`;

// A escolha fica guardada no navegador, pra nao precisar trocar a cada ficha.
const CHAVE = "papel-impressao";
const ouvintes = new Set<() => void>();
let escolhido: Papel | null = null;

function lerPapel(): Papel {
  if (!escolhido) {
    try {
      escolhido = localStorage.getItem(CHAVE) === "A6" ? "A6" : "A5";
    } catch {
      escolhido = "A5";
    }
  }
  return escolhido;
}

function trocarPapel(papel: Papel) {
  escolhido = papel;
  try {
    localStorage.setItem(CHAVE, papel);
  } catch {
    // Sem armazenamento: vale so ate fechar a pagina.
  }
  ouvintes.forEach((avisar) => avisar());
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
  };
}

// Barra que so aparece na tela (some ao imprimir): tamanho do papel, botao de
// imprimir e voltar.
export function PrintToolbar({ voltarHref, titulo }: { voltarHref: string; titulo: string }) {
  const papel = useSyncExternalStore(assinar, lerPapel, (): Papel => "A5");

  return (
    <div className="no-print sticky top-0 z-10 border-b border-border bg-card px-4 py-3">
      <div className="mx-auto flex max-w-[148mm] flex-wrap items-center justify-between gap-3">
        <Link href={voltarHref} className="text-sm text-muted hover:text-ink">
          ← Voltar
        </Link>
        <div className="flex items-center gap-3">
          {papel === "A6" && <style>{CSS_A6}</style>}
          <span className="text-xs text-muted">{titulo}</span>
          <div className="flex rounded-full border border-border p-0.5 text-xs font-semibold" role="group" aria-label="Tamanho do papel">
            {(["A5", "A6"] as const).map((opcao) => (
              <button
                key={opcao}
                onClick={() => trocarPapel(opcao)}
                aria-pressed={papel === opcao}
                className={`rounded-full px-3 py-1 ${papel === opcao ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
              >
                {opcao}
              </button>
            ))}
          </div>
          <button
            onClick={() => window.print()}
            className="rounded-full bg-vinho px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}

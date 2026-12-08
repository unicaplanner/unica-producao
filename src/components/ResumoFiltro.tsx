// Linha de resultado dos filtros: "12 de 50 pedidos · 26 peças" e, abaixo,
// os itens que faltam produzir nesses pedidos ja somados (como no Agrupado
// por item). So aparece quando tem filtro ligado.
export function ResumoFiltro({
  filtrados,
  total,
  pecas,
  aProduzir,
}: {
  filtrados: number;
  total: number;
  pecas: number;
  aProduzir: { label: string; quantidade: number }[];
}) {
  const totalPecas = aProduzir.reduce((s, i) => s + i.quantidade, 0);
  return (
    <div className="rounded-[10px] border border-border bg-card px-4 py-3">
      <p className="text-sm text-ink">
        <strong className="text-base">{filtrados}</strong>{" "}
        <span className="text-muted">
          de {total} pedidos abertos · {pecas} peça{pecas === 1 ? "" : "s"}
        </span>
      </p>
      {filtrados > 0 && (
        <details className="mt-1.5">
          <summary className="cursor-pointer text-[12.5px] font-semibold text-vinho">
            O que produzir para esses pedidos ({totalPecas} peça{totalPecas === 1 ? "" : "s"} pendente
            {totalPecas === 1 ? "" : "s"})
          </summary>
          {aProduzir.length === 0 ? (
            <p className="mt-1.5 text-sm text-muted">Nada pendente: está tudo produzido.</p>
          ) : (
            <ul className="mt-1.5 columns-1 gap-6 text-sm sm:columns-2">
              {aProduzir.map((i) => (
                <li key={i.label} className="break-inside-avoid py-0.5 text-ink">
                  <b>{i.quantidade}×</b> {i.label}
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
    </div>
  );
}

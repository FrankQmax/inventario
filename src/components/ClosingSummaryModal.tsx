import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  MessageCircle,
  X,
} from 'lucide-react';
import { DailyClosingRecord } from '../types/inventory';

interface ClosingSummaryModalProps {
  record: DailyClosingRecord | null;
  onClose: () => void;
  onShareWhatsApp: (record: DailyClosingRecord) => void;
}

export const ClosingSummaryModal: React.FC<ClosingSummaryModalProps> = ({
  record,
  onClose,
  onShareWhatsApp,
}) => {
  const [filterMode, setFilterMode] = useState<'movements' | 'all'>('movements');
  const [copied, setCopied] = useState(false);

  const hasMovements = useMemo(() => {
    if (!record) return false;
    return record.items.some(
      (it) => it.entrada > 0 || it.branch1 > 0 || it.branch2 > 0
    );
  }, [record]);

  const displayedItems = useMemo(() => {
    if (!record) return [];
    if (filterMode === 'movements' && hasMovements) {
      return record.items.filter(
        (it) => it.entrada > 0 || it.branch1 > 0 || it.branch2 > 0
      );
    }
    return record.items;
  }, [record, filterMode, hasMovements]);

  const brandBreakdown = useMemo(() => {
    if (!record) return [];
    const map = new Map<
      string,
      {
        brandName: string;
        deposito: number;
        entrada: number;
        branch1: number;
        branch2: number;
        totalFinal: number;
      }
    >();

    for (const it of record.items) {
      const key = it.brandName || 'GENERAL';
      const cur = map.get(key) || {
        brandName: key,
        deposito: 0,
        entrada: 0,
        branch1: 0,
        branch2: 0,
        totalFinal: 0,
      };
      cur.deposito += it.depositoInicial;
      cur.entrada += it.entrada;
      cur.branch1 += it.branch1;
      cur.branch2 += it.branch2;
      cur.totalFinal += it.totalFinal;
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [record]);

  if (!record) return null;

  const totalOut = record.totals.branch1 + record.totals.branch2;

  const handleCopySummary = async () => {
    const lines = [
      `CUADRO DE CIERRE DE INVENTARIO (${record.dateLabel})`,
      `Depósito Base: ${record.totals.depositoInicial}`,
      `Entradas (+): +${record.totals.entrada}`,
      `${record.branch1Name} (-): -${record.totals.branch1}`,
      `${record.branch2Name} (-): -${record.totals.branch2}`,
      `Saldo Final: ${record.totals.totalFinal}`,
      '',
      'RESUMEN POR MARCA:',
      ...brandBreakdown.map(
        (b) =>
          `${b.brandName} | Base: ${b.deposito} | Ent: +${b.entrada} | ${record.branch1Name}: -${b.branch1} | ${record.branch2Name}: -${b.branch2} | Final: ${b.totalFinal}`
      ),
      '',
      'DETALLE DE ARTÍCULOS:',
      ...displayedItems.map(
        (it) =>
          `${it.name} | Base: ${it.depositoInicial} | Ent: +${it.entrada} | ${record.branch1Name}: -${it.branch1} | ${record.branch2Name}: -${it.branch2} | Total: ${it.totalFinal}`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  const handleDownloadCsv = () => {
    const headers = [
      'Marca',
      'Artículo',
      'Depósito Base',
      'Entradas (+)',
      `${record.branch1Name} (-)`,
      `${record.branch2Name} (-)`,
      'Total Final',
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = record.items.map((it) =>
      [
        it.brandName,
        it.name,
        it.depositoInicial,
        it.entrada,
        it.branch1,
        it.branch2,
        it.totalFinal,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const totalRow = [
      'TOTAL GENERAL',
      '',
      record.totals.depositoInicial,
      record.totals.entrada,
      record.totals.branch1,
      record.totals.branch2,
      record.totals.totalFinal,
    ]
      .map(escapeCsv)
      .join(',');

    const csv = ['\uFEFF' + headers.map(escapeCsv).join(','), ...rows, totalRow].join(
      '\n'
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cierre-inventario-${record.dateLabel.replace(/\//g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[1px] sm:items-center sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="closing-summary-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <div>
              <h2
                id="closing-summary-title"
                className="text-base sm:text-lg font-bold text-slate-900"
              >
                Cuadro de Resultados del Cierre
              </h2>
              <p className="text-xs text-slate-500">
                Fecha de cierre: {record.dateLabel} · El saldo final pasó a Depósito Base
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Cerrar cuadro"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* 4-Box Results Summary */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium text-slate-500">Depósito Inicial</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {record.totals.depositoInicial}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
              <p className="text-xs font-medium text-emerald-800">
                Entradas Sumadas (+)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                {record.totals.entrada > 0 ? `+${record.totals.entrada}` : '0'}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-4 py-3">
              <p className="text-xs font-medium text-slate-700">
                Salidas Sucursales (-)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {totalOut > 0 ? `-${totalOut}` : '0'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                {record.branch1Name}: {record.totals.branch1} ·{' '}
                {record.branch2Name}: {record.totals.branch2}
              </p>
            </div>

            <div className="rounded-xl border border-slate-900 bg-slate-900 px-4 py-3 text-white">
              <p className="text-xs font-medium text-slate-300">
                Saldo Final Total
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                {record.totals.totalFinal}
              </p>
            </div>
          </div>

          {/* Summary Table by Brand */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">
              Resultados por Marca
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pl-4 pr-3">Marca</th>
                    <th className="px-3 py-2.5 text-right">Base</th>
                    <th className="px-3 py-2.5 text-right text-emerald-800">
                      Entrada (+)
                    </th>
                    <th className="px-3 py-2.5 text-right text-amber-900 whitespace-nowrap">
                      {record.branch1Name} (-)
                    </th>
                    <th className="px-3 py-2.5 text-right text-sky-900 whitespace-nowrap">
                      {record.branch2Name} (-)
                    </th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Total Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brandBreakdown.map((b) => (
                    <tr key={b.brandName} className="hover:bg-slate-50">
                      <td className="py-2 pl-4 pr-3 font-semibold text-slate-800">
                        {b.brandName}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700">
                        {b.deposito}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-emerald-700">
                        {b.entrada > 0 ? `+${b.entrada}` : '0'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-amber-900">
                        {b.branch1 > 0 ? `-${b.branch1}` : '0'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-sky-900">
                        {b.branch2 > 0 ? `-${b.branch2}` : '0'}
                      </td>
                      <td className="py-2 pl-3 pr-4 text-right font-mono font-bold tabular-nums text-slate-900">
                        {b.totalFinal}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-300 bg-slate-100/80 font-semibold text-slate-900">
                    <td className="py-2.5 pl-4 pr-3">Total General</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {record.totals.depositoInicial}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                      {record.totals.entrada > 0
                        ? `+${record.totals.entrada}`
                        : '0'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-900">
                      {record.totals.branch1 > 0
                        ? `-${record.totals.branch1}`
                        : '0'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-sky-900">
                      {record.totals.branch2 > 0
                        ? `-${record.totals.branch2}`
                        : '0'}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono font-bold tabular-nums text-slate-900">
                      {record.totals.totalFinal}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Item-by-Item Resulting Table */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Detalle por Artículo ({displayedItems.length})
              </h3>
              {hasMovements && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setFilterMode('movements')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      filterMode === 'movements'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Con movimiento
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      filterMode === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Todos ({record.items.length})
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="py-2 pl-4 pr-2">Artículo</th>
                    <th className="px-2 py-2 text-right">Base</th>
                    <th className="px-2 py-2 text-right text-emerald-800">
                      Entrada
                    </th>
                    <th className="px-2 py-2 text-right text-amber-900 whitespace-nowrap">
                      {record.branch1Name}
                    </th>
                    <th className="px-2 py-2 text-right text-sky-900 whitespace-nowrap">
                      {record.branch2Name}
                    </th>
                    <th className="py-2 pl-2 pr-4 text-right">Saldo Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedItems.map((it) => (
                    <tr key={it.id} className="hover:bg-slate-50">
                      <td className="py-2 pl-4 pr-2">
                        <span className="font-medium text-slate-900">
                          {it.name}
                        </span>
                        <span className="ml-1.5 text-[11px] text-slate-400">
                          {it.brandName}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-slate-700">
                        {it.depositoInicial}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-emerald-700">
                        {it.entrada > 0 ? `+${it.entrada}` : '—'}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-amber-900">
                        {it.branch1 > 0 ? `-${it.branch1}` : '—'}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-sky-900">
                        {it.branch2 > 0 ? `-${it.branch2}` : '—'}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right font-mono font-bold tabular-nums text-slate-900">
                        {it.totalFinal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50/80 px-5 py-4 sm:rounded-b-2xl sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copiar cuadro</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-4 w-4" />
              <span>Descargar Excel (CSV)</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onShareWhatsApp(record)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Enviar por WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

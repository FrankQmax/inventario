import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eraser,
  MessageCircle,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  BrandGroup,
  BranchSettings,
  DailyClosingRecord,
  InventoryItem,
} from '../types/inventory';
import { formatShortDate, getItemTotal } from '../utils/inventoryUtils';

interface ClosingsViewProps {
  brands: BrandGroup[];
  items: InventoryItem[];
  settings: BranchSettings;
  closings: DailyClosingRecord[];
  onApplyClosing: () => void;
  onClearTodayMovements: () => void;
  onDeleteClosingRecord: (id: string) => void;
  onShareClosingWhatsApp: (record: DailyClosingRecord) => void;
  onShareCurrentWhatsApp: () => void;
  onOpenClosingSummary: (record: DailyClosingRecord) => void;
}

export const ClosingsView: React.FC<ClosingsViewProps> = ({
  brands,
  items,
  settings,
  closings,
  onApplyClosing,
  onClearTodayMovements,
  onDeleteClosingRecord,
  onShareClosingWhatsApp,
  onShareCurrentWhatsApp,
  onOpenClosingSummary,
}) => {
  const [confirmClosing, setConfirmClosing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [justClosedBanner, setJustClosedBanner] = useState(false);

  const totalDep = items.reduce((a, i) => a + i.deposito, 0);
  const totalEnt = items.reduce((a, i) => a + i.entrada, 0);
  const totalB1 = items.reduce((a, i) => a + i.branch1, 0);
  const totalB2 = items.reduce((a, i) => a + i.branch2, 0);
  const totalFinal = items.reduce((a, i) => a + getItemTotal(i), 0);

  const hasMovements = items.some(
    (i) => i.entrada > 0 || i.branch1 > 0 || i.branch2 > 0
  );

  const handleConfirmCloseDay = () => {
    onApplyClosing();
    setConfirmClosing(false);
    setJustClosedBanner(true);
    setTimeout(() => setJustClosedBanner(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Live End-of-Day Summary Card */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Resumen de Cierre del Día
            </h2>
            <p className="text-sm text-slate-500">
              Suma las entradas (+) y resta las salidas de {settings.branch1Name} y{' '}
              {settings.branch2Name} al saldo en depósito ({formatShortDate()}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onShareCurrentWhatsApp}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar resumen por WhatsApp
            </button>

            {!confirmClear ? (
              <button
                type="button"
                disabled={!hasMovements}
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
              >
                <Eraser className="h-4 w-4" />
                Limpiar movimientos
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5">
                <span className="text-xs font-medium text-slate-700">
                  ¿Poner en 0 sin cambiar depósito?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearTodayMovements();
                    setConfirmClear(false);
                  }}
                  className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white"
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-200"
                >
                  No
                </button>
              </div>
            )}

            {!confirmClosing ? (
              <button
                type="button"
                onClick={() => setConfirmClosing(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                Aplicar cierre del día
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5">
                <span className="text-xs font-medium text-emerald-950">
                  El Total pasará a ser el nuevo Depósito. ¿Confirmar?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmCloseDay}
                  className="rounded-md bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Confirmar cierre
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClosing(false)}
                  className="rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-emerald-100"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {justClosedBanner && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-900">
            Cierre aplicado correctamente. El saldo final pasó a Depósito y se guardó en el historial.
          </div>
        )}

        {/* Brand Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 pl-5 pr-3">Marca</th>
                <th className="px-3 py-2.5 text-right">Depósito Base</th>
                <th className="px-3 py-2.5 text-right text-emerald-800">
                  Entradas (+)
                </th>
                <th className="px-3 py-2.5 text-right text-amber-900">
                  {settings.branch1Name} (-)
                </th>
                <th className="px-3 py-2.5 text-right text-sky-900">
                  {settings.branch2Name} (-)
                </th>
                <th className="py-2.5 pl-3 pr-5 text-right">Saldo Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {brands.map((brand) => {
                const brandItems = items.filter((i) => i.brandId === brand.id);
                if (brandItems.length === 0) return null;
                const dep = brandItems.reduce((a, i) => a + i.deposito, 0);
                const ent = brandItems.reduce((a, i) => a + i.entrada, 0);
                const b1 = brandItems.reduce((a, i) => a + i.branch1, 0);
                const b2 = brandItems.reduce((a, i) => a + i.branch2, 0);
                const fin = brandItems.reduce((a, i) => a + getItemTotal(i), 0);

                return (
                  <tr key={brand.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pl-5 pr-3 font-semibold text-slate-800">
                      {brand.name}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {dep}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                      {ent > 0 ? `+${ent}` : '0'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-900">
                      {b1 > 0 ? `-${b1}` : '0'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-sky-900">
                      {b2 > 0 ? `-${b2}` : '0'}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono font-bold tabular-nums text-slate-900">
                      {fin}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-300 bg-slate-100/70 font-semibold text-slate-900">
                <td className="py-3 pl-5 pr-3">Total General</td>
                <td className="px-3 py-3 text-right font-mono tabular-nums">
                  {totalDep}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700">
                  {totalEnt > 0 ? `+${totalEnt}` : '0'}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-amber-900">
                  {totalB1 > 0 ? `-${totalB1}` : '0'}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-sky-900">
                  {totalB2 > 0 ? `-${totalB2}` : '0'}
                </td>
                <td className="py-3 pl-3 pr-5 text-right font-mono text-base font-bold tabular-nums text-slate-900">
                  {totalFinal}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Historical Closings */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            Historial de Cierres Guardados
          </h3>
          <p className="text-xs text-slate-500">
            Cada vez que aplicas el cierre del día, el detalle queda registrado aquí para consulta o reenvío por WhatsApp.
          </p>
        </div>

        {closings.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            Aún no has aplicado ningún cierre del día. Cuando termines la jornada, haz clic en &ldquo;Aplicar cierre del día&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {closings.map((rec) => {
              const isExpanded = expandedId === rec.id;
              return (
                <div key={rec.id} className="px-5 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Cierre {rec.dateLabel}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Depósito: {rec.totals.depositoInicial}
                        <span aria-hidden="true"> · </span>
                        Entradas: +{rec.totals.entrada}
                        <span aria-hidden="true"> · </span>
                        {rec.branch1Name}: -{rec.totals.branch1}
                        <span aria-hidden="true"> · </span>
                        {rec.branch2Name}: -{rec.totals.branch2}
                        <span aria-hidden="true"> · </span>
                        <span className="font-semibold text-slate-800">
                          Total Final: {rec.totals.totalFinal}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenClosingSummary(rec)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Table2 className="h-3.5 w-3.5" />
                        Ver cuadro
                      </button>
                      <button
                        type="button"
                        onClick={() => onShareClosingWhatsApp(rec)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : rec.id)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {isExpanded ? (
                          <>
                            Ocultar <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Detalle rápido <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteClosingRecord(rec.id)}
                        aria-label={`Eliminar cierre del ${rec.dateLabel}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                            <th className="px-3 py-2">Artículo</th>
                            <th className="px-3 py-2 text-right">Depósito</th>
                            <th className="px-3 py-2 text-right">Entrada (+)</th>
                            <th className="px-3 py-2 text-right">
                              {rec.branch1Name} (-)
                            </th>
                            <th className="px-3 py-2 text-right">
                              {rec.branch2Name} (-)
                            </th>
                            <th className="px-3 py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rec.items.map((it) => (
                            <tr key={it.id}>
                              <td className="px-3 py-1.5 font-medium text-slate-800">
                                {it.name}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono tabular-nums">
                                {it.depositoInicial}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono tabular-nums text-emerald-700">
                                {it.entrada > 0 ? `+${it.entrada}` : '—'}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono tabular-nums text-amber-900">
                                {it.branch1 > 0 ? `-${it.branch1}` : '—'}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono tabular-nums text-sky-900">
                                {it.branch2 > 0 ? `-${it.branch2}` : '—'}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono font-semibold tabular-nums">
                                {it.totalFinal}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

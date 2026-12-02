import React, { useRef, useState } from 'react';
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ActiveView,
  BrandGroup,
  BranchSettings,
  InventoryItem,
} from '../types/inventory';
import { getBrandHeaderStyle, getItemTotal } from '../utils/inventoryUtils';

type EditableField = 'deposito' | 'entrada' | 'branch1' | 'branch2';

interface InventoryTableProps {
  brands: BrandGroup[];
  items: InventoryItem[];
  settings: BranchSettings;
  activeView: ActiveView;
  searchQuery: string;
  brandFilter: string;
  onlyMovements: boolean;
  onUpdateField: (itemId: string, field: EditableField, value: number) => void;
  onEditItem: (item: InventoryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onAddArticleClick: (brandId?: string) => void;
}

export const InventoryTable: React.FC<InventoryTableProps> = ({
  brands,
  items,
  settings,
  activeView,
  searchQuery,
  brandFilter,
  onlyMovements,
  onUpdateField,
  onEditItem,
  onDeleteItem,
  onAddArticleClick,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleBrands = brands.filter((b) =>
    brandFilter === 'all' ? true : b.id === brandFilter
  );

  // Build ordered list of visible items for vertical keyboard navigation
  const sections = visibleBrands
    .map((brand) => {
      const brandItems = items.filter((item) => {
        if (item.brandId !== brand.id) return false;
        if (
          normalizedQuery &&
          !item.name.toLowerCase().includes(normalizedQuery) &&
          !brand.name.toLowerCase().includes(normalizedQuery)
        ) {
          return false;
        }
        if (onlyMovements) {
          if (activeView === 'branch1') return item.branch1 > 0;
          if (activeView === 'branch2') return item.branch2 > 0;
          return item.entrada > 0 || item.branch1 > 0 || item.branch2 > 0;
        }
        return true;
      });
      return { brand, items: brandItems };
    })
    .filter((sec) => sec.items.length > 0);

  const flatIds = sections.flatMap((s) => s.items.map((it) => it.id));

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    itemId: string,
    field: EditableField
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const idx = flatIds.indexOf(itemId);
      if (idx !== -1 && idx + 1 < flatIds.length) {
        const nextEl = inputRefs.current[`${flatIds[idx + 1]}:${field}`];
        nextEl?.focus();
        nextEl?.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = flatIds.indexOf(itemId);
      if (idx > 0) {
        const prevEl = inputRefs.current[`${flatIds[idx - 1]}:${field}`];
        prevEl?.focus();
        prevEl?.select();
      }
    }
  };

  const handleNumericChange = (
    itemId: string,
    field: EditableField,
    raw: string
  ) => {
    if (raw === '') {
      onUpdateField(itemId, field, 0);
      return;
    }
    const parsed = Math.max(0, Math.floor(Number(raw) || 0));
    onUpdateField(itemId, field, parsed);
  };

  const stepValue = (
    item: InventoryItem,
    field: EditableField,
    delta: number
  ) => {
    const next = Math.max(0, item[field] + delta);
    onUpdateField(item.id, field, next);
  };

  if (sections.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
        <p className="text-base font-semibold text-slate-900">
          No se encontraron artículos
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {onlyMovements
            ? 'Todavía no hay entradas ni salidas registradas hoy para esta vista.'
            : 'Prueba con otro término de búsqueda o agrega un nuevo artículo al inventario.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onAddArticleClick(brandFilter)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Agregar artículo
          </button>
        </div>
      </div>
    );
  }

  const showBranch1 = activeView === 'general' || activeView === 'branch1';
  const showBranch2 = activeView === 'general' || activeView === 'branch2';

  return (
    <div className="space-y-6">
      {sections.map(({ brand, items: brandItems }) => {
        const style = getBrandHeaderStyle(brand.color);
        const sumDep = brandItems.reduce((acc, it) => acc + it.deposito, 0);
        const sumEnt = brandItems.reduce((acc, it) => acc + it.entrada, 0);
        const sumB1 = brandItems.reduce((acc, it) => acc + it.branch1, 0);
        const sumB2 = brandItems.reduce((acc, it) => acc + it.branch2, 0);
        const sumTotal = brandItems.reduce(
          (acc, it) => acc + getItemTotal(it),
          0
        );

        return (
          <section
            key={brand.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            {/* Brand Header */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border-b ${style.border} ${style.bg} px-4 py-3 sm:px-5`}
            >
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-xs ${style.swatch}`}
                  aria-hidden="true"
                />
                <h2 className={`text-sm font-bold tracking-wide ${style.text}`}>
                  {brand.name}
                </h2>
                <span className="text-xs text-slate-600 tabular-nums">
                  {brandItems.length}{' '}
                  {brandItems.length === 1 ? 'artículo' : 'artículos'}
                  <span aria-hidden="true"> · </span>
                  Act. {brand.updatedAt}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onAddArticleClick(brand.id)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300/80 bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar a {brand.name}
              </button>
            </div>

            {/* Desktop Spreadsheet Grid */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pl-5 pr-3">Descripción</th>
                    <th className="w-28 px-2 py-2.5 text-right">Depósito</th>
                    <th className="w-28 px-2 py-2.5 text-right text-emerald-800">
                      Entrada (+)
                    </th>
                    {showBranch1 && (
                      <th className="w-44 px-2 py-2.5 text-right text-slate-800 whitespace-nowrap">
                        {settings.branch1Name} (-)
                      </th>
                    )}
                    {showBranch2 && (
                      <th className="w-44 px-2 py-2.5 text-right text-slate-800 whitespace-nowrap">
                        {settings.branch2Name} (-)
                      </th>
                    )}
                    <th className="w-28 px-3 py-2.5 text-right">Total</th>
                    <th className="w-24 py-2.5 pl-2 pr-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {brandItems.map((item) => {
                    const total = getItemTotal(item);
                    const isNegative = total < 0;
                    const isZero = total === 0;

                    return (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-slate-50/90"
                      >
                        <td className="py-2 pl-5 pr-3 font-medium text-slate-800">
                          <div className="flex items-center justify-between gap-2">
                            <span>{item.name}</span>
                            {isNegative && (
                              <span className="text-[11px] font-semibold text-red-600 whitespace-nowrap">
                                Faltante
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Depósito */}
                        <td className="px-2 py-1.5">
                          <input
                            ref={(el) => {
                              inputRefs.current[`${item.id}:deposito`] = el;
                            }}
                            type="number"
                            inputMode="numeric"
                            min="0"
                            aria-label={`Depósito de ${item.name}`}
                            value={item.deposito}
                            onFocus={(e) => e.target.select()}
                            onKeyDown={(e) =>
                              handleKeyDown(e, item.id, 'deposito')
                            }
                            onChange={(e) =>
                              handleNumericChange(
                                item.id,
                                'deposito',
                                e.target.value
                              )
                            }
                            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-right font-mono text-sm tabular-nums text-slate-900 transition-colors hover:border-slate-300 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                          />
                        </td>

                        {/* Entrada (+) */}
                        <td className="px-2 py-1.5">
                          <input
                            ref={(el) => {
                              inputRefs.current[`${item.id}:entrada`] = el;
                            }}
                            type="number"
                            inputMode="numeric"
                            min="0"
                            placeholder="0"
                            aria-label={`Entrada para ${item.name}`}
                            value={item.entrada === 0 ? '' : item.entrada}
                            onFocus={(e) => e.target.select()}
                            onKeyDown={(e) =>
                              handleKeyDown(e, item.id, 'entrada')
                            }
                            onChange={(e) =>
                              handleNumericChange(
                                item.id,
                                'entrada',
                                e.target.value
                              )
                            }
                            className={`w-full rounded-md border px-2.5 py-1 text-right font-mono text-sm tabular-nums transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 ${
                              item.entrada > 0
                                ? 'border-emerald-300 bg-emerald-50/70 font-semibold text-emerald-800'
                                : 'border-slate-200 bg-white text-slate-700 placeholder:text-slate-300 hover:border-slate-300'
                            }`}
                          />
                        </td>

                        {/* Branch 1 (FRANK) */}
                        {showBranch1 && (
                          <td className="px-2 py-1.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => stepValue(item, 'branch1', -1)}
                                disabled={item.branch1 <= 0}
                                aria-label={`Restar 1 a ${settings.branch1Name} en ${item.name}`}
                                className="hidden xl:inline-flex h-7 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <input
                                ref={(el) => {
                                  inputRefs.current[`${item.id}:branch1`] = el;
                                }}
                                type="number"
                                inputMode="numeric"
                                min="0"
                                placeholder="0"
                                aria-label={`${settings.branch1Name} para ${item.name}`}
                                value={item.branch1 === 0 ? '' : item.branch1}
                                onFocus={(e) => e.target.select()}
                                onKeyDown={(e) =>
                                  handleKeyDown(e, item.id, 'branch1')
                                }
                                onChange={(e) =>
                                  handleNumericChange(
                                    item.id,
                                    'branch1',
                                    e.target.value
                                  )
                                }
                                className={`w-20 rounded-md border px-2.5 py-1 text-right font-mono text-sm tabular-nums transition-colors focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${
                                  item.branch1 > 0
                                    ? 'border-amber-300 bg-amber-50/70 font-semibold text-amber-950'
                                    : 'border-slate-200 bg-white text-slate-700 placeholder:text-slate-300 hover:border-slate-300'
                                }`}
                              />
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => stepValue(item, 'branch1', 1)}
                                aria-label={`Sumar 1 a ${settings.branch1Name} en ${item.name}`}
                                className="hidden xl:inline-flex h-7 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        )}

                        {/* Branch 2 (KILEO) */}
                        {showBranch2 && (
                          <td className="px-2 py-1.5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => stepValue(item, 'branch2', -1)}
                                disabled={item.branch2 <= 0}
                                aria-label={`Restar 1 a ${settings.branch2Name} en ${item.name}`}
                                className="hidden xl:inline-flex h-7 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <input
                                ref={(el) => {
                                  inputRefs.current[`${item.id}:branch2`] = el;
                                }}
                                type="number"
                                inputMode="numeric"
                                min="0"
                                placeholder="0"
                                aria-label={`${settings.branch2Name} para ${item.name}`}
                                value={item.branch2 === 0 ? '' : item.branch2}
                                onFocus={(e) => e.target.select()}
                                onKeyDown={(e) =>
                                  handleKeyDown(e, item.id, 'branch2')
                                }
                                onChange={(e) =>
                                  handleNumericChange(
                                    item.id,
                                    'branch2',
                                    e.target.value
                                  )
                                }
                                className={`w-20 rounded-md border px-2.5 py-1 text-right font-mono text-sm tabular-nums transition-colors focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${
                                  item.branch2 > 0
                                    ? 'border-sky-300 bg-sky-50/70 font-semibold text-sky-950'
                                    : 'border-slate-200 bg-white text-slate-700 placeholder:text-slate-300 hover:border-slate-300'
                                }`}
                              />
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => stepValue(item, 'branch2', 1)}
                                aria-label={`Sumar 1 a ${settings.branch2Name} en ${item.name}`}
                                className="hidden xl:inline-flex h-7 w-6 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        )}

                        {/* TOTAL */}
                        <td
                          className={`px-3 py-2 text-right font-mono text-sm font-bold tabular-nums ${
                            isNegative
                              ? 'text-red-600'
                              : isZero
                              ? 'text-slate-400'
                              : 'text-slate-900'
                          }`}
                        >
                          {total}
                        </td>

                        {/* Row Actions */}
                        <td className="py-1.5 pl-2 pr-4 text-right">
                          {confirmDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteItem(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                              >
                                Borrar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded px-1.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => onEditItem(item)}
                                aria-label={`Editar ${item.name}`}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label={`Eliminar ${item.name}`}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

                {/* Brand Subtotal Footer */}
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-700">
                    <td className="py-2.5 pl-5 pr-3">Subtotal {brand.name}</td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      {sumDep}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                      {sumEnt > 0 ? `+${sumEnt}` : '0'}
                    </td>
                    {showBranch1 && (
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums text-amber-900">
                        {sumB1 > 0 ? `-${sumB1}` : '0'}
                      </td>
                    )}
                    {showBranch2 && (
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums text-sky-900">
                        {sumB2 > 0 ? `-${sumB2}` : '0'}
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                      {sumTotal}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="divide-y divide-slate-200 md:hidden">
              {brandItems.map((item) => {
                const total = getItemTotal(item);
                return (
                  <div key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          Total restante:{' '}
                          <span
                            className={`font-mono font-bold ${
                              total < 0 ? 'text-red-600' : 'text-slate-900'
                            }`}
                          >
                            {total}
                          </span>
                          {total < 0 && (
                            <span className="ml-1.5 font-semibold text-red-600">
                              (Faltante)
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          aria-label={`Editar ${item.name}`}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteItem(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Eliminar ${item.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Depósito
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={item.deposito}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleNumericChange(
                              item.id,
                              'deposito',
                              e.target.value
                            )
                          }
                          className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-right font-mono text-sm tabular-nums text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-emerald-800">
                          Entrada (+)
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          placeholder="0"
                          value={item.entrada === 0 ? '' : item.entrada}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleNumericChange(
                              item.id,
                              'entrada',
                              e.target.value
                            )
                          }
                          className="h-11 w-full rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 text-right font-mono text-sm tabular-nums text-emerald-900"
                        />
                      </div>

                      {showBranch1 && (
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-amber-900">
                            {settings.branch1Name} (-)
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => stepValue(item, 'branch1', -1)}
                              disabled={item.branch1 <= 0}
                              aria-label={`Restar 1 a ${settings.branch1Name} en ${item.name}`}
                              className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-950 active:bg-amber-100 disabled:opacity-35"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              placeholder="0"
                              value={item.branch1 === 0 ? '' : item.branch1}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) =>
                                handleNumericChange(
                                  item.id,
                                  'branch1',
                                  e.target.value
                                )
                              }
                              className="h-11 min-w-0 flex-1 rounded-lg border border-amber-300 bg-amber-50/40 px-2 text-right font-mono text-sm font-semibold tabular-nums text-amber-950"
                            />
                            <button
                              type="button"
                              onClick={() => stepValue(item, 'branch1', 1)}
                              aria-label={`Sumar 1 a ${settings.branch1Name} en ${item.name}`}
                              className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-950 active:bg-amber-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {showBranch2 && (
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-sky-900">
                            {settings.branch2Name} (-)
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => stepValue(item, 'branch2', -1)}
                              disabled={item.branch2 <= 0}
                              aria-label={`Restar 1 a ${settings.branch2Name} en ${item.name}`}
                              className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-300 bg-white text-sky-950 active:bg-sky-100 disabled:opacity-35"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              placeholder="0"
                              value={item.branch2 === 0 ? '' : item.branch2}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) =>
                                handleNumericChange(
                                  item.id,
                                  'branch2',
                                  e.target.value
                                )
                              }
                              className="h-11 min-w-0 flex-1 rounded-lg border border-sky-300 bg-sky-50/40 px-2 text-right font-mono text-sm font-semibold tabular-nums text-sky-950"
                            />
                            <button
                              type="button"
                              onClick={() => stepValue(item, 'branch2', 1)}
                              aria-label={`Sumar 1 a ${settings.branch2Name} en ${item.name}`}
                              className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-300 bg-white text-sky-950 active:bg-sky-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};

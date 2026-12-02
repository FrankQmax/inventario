import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { BrandGroup, BranchSettings, InventoryItem } from '../types/inventory';

export interface ExtractedPhotoRow {
  tempId: string;
  selected: boolean;
  brand: string;
  name: string;
  deposito: number | null;
  entrada: number;
  branch1: number;
  branch2: number;
  matchedItemId: string | null;
}

export type PhotoApplyMode = 'replace' | 'add';
export type PhotoTargetDestination =
  | 'branch1'
  | 'branch2'
  | 'entrada'
  | 'deposito'
  | 'auto';

interface PhotoImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  brands: BrandGroup[];
  items: InventoryItem[];
  settings: BranchSettings;
  defaultTarget?: PhotoTargetDestination;
  onApplyRows: (rows: ExtractedPhotoRow[], mode: PhotoApplyMode) => void;
}

interface SelectedImage {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
}

function readFileAsCompressedDataUrl(file: File): Promise<{
  mimeType: string;
  dataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la foto.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () =>
        resolve({
          mimeType: file.type || 'image/jpeg',
          dataUrl: rawUrl,
        });
      img.onload = () => {
        const maxDim = 1800;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && file.size <= 1_500_000) {
          resolve({
            mimeType: file.type || 'image/jpeg',
            dataUrl: rawUrl,
          });
          return;
        }
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            mimeType: file.type || 'image/jpeg',
            dataUrl: rawUrl,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        resolve({
          mimeType: 'image/jpeg',
          dataUrl: compressed,
        });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function normalizeName(text: string): string {
  return text.trim().toUpperCase().replace(/\s+/g, ' ');
}

export const PhotoImportModal: React.FC<PhotoImportModalProps> = ({
  isOpen,
  onClose,
  brands,
  items,
  settings,
  defaultTarget = 'branch1',
  onApplyRows,
}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [targetDestination, setTargetDestination] =
    useState<PhotoTargetDestination>(defaultTarget);
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [extractedRows, setExtractedRows] = useState<ExtractedPhotoRow[] | null>(
    null
  );
  const [applyMode, setApplyMode] = useState<PhotoApplyMode>('add');

  useEffect(() => {
    if (!isOpen) return;
    setTargetDestination(defaultTarget);
    setApplyMode(defaultTarget === 'deposito' ? 'replace' : 'add');
    setError('');
  }, [isOpen, defaultTarget]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setImages([]);
    setExtractedRows(null);
    setError('');
    setIsAnalyzing(false);
    onClose();
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');

    const availableSlots = Math.max(0, 5 - images.length);
    if (availableSlots === 0) {
      setError('Ya tienes el máximo de 5 fotos seleccionadas.');
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, availableSlots);
    if (fileList.length > availableSlots) {
      setError('Solo se agregaron las primeras fotos (máximo 5 a la vez).');
    }

    try {
      const loaded: SelectedImage[] = [];
      for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) continue;
        const { mimeType, dataUrl } = await readFileAsCompressedDataUrl(file);
        loaded.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name || 'Foto de cámara',
          mimeType,
          dataUrl,
        });
      }
      setImages((prev) => [...prev, ...loaded]);
      setExtractedRows(null);
    } catch {
      setError('No se pudo procesar una de las fotos seleccionadas.');
    }
  };

  const handleAnalyze = async () => {
    if (images.length === 0) {
      setError('Primero toma o selecciona una foto.');
      return;
    }

    setError('');
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/inventory/parse-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: images.map((im) => ({
            mimeType: im.mimeType,
            data: im.dataUrl,
          })),
          targetDestination,
          branch1Name: settings.branch1Name,
          branch2Name: settings.branch2Name,
          existingBrands: brands.map((b) => b.name),
          existingItems: items.map((it) => it.name),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'No se pudieron leer los datos.');
      }

      const rawItems = Array.isArray(data.items) ? data.items : [];
      if (rawItems.length === 0) {
        setError(
          'No se detectaron artículos en la foto. Intenta acercar más la cámara y asegurar buena luz.'
        );
        setIsAnalyzing(false);
        return;
      }

      const itemByNormName = new Map(
        items.map((it) => [normalizeName(it.name), it])
      );

      const rows: ExtractedPhotoRow[] = rawItems.map(
        (
          row: {
            brand: string;
            name: string;
            deposito: number | null;
            entrada: number;
            branch1: number;
            branch2: number;
          },
          idx: number
        ) => {
          const norm = normalizeName(row.name);
          const matched = itemByNormName.get(norm);
          return {
            tempId: `row-${Date.now()}-${idx}`,
            selected: true,
            brand: (row.brand || 'GENERAL').trim().toUpperCase(),
            name: norm,
            deposito: row.deposito,
            entrada: Number(row.entrada) || 0,
            branch1: Number(row.branch1) || 0,
            branch2: Number(row.branch2) || 0,
            matchedItemId: matched ? matched.id : null,
          };
        }
      );

      setExtractedRows(rows);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error leyendo la foto.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateRowField = (
    tempId: string,
    patch: Partial<ExtractedPhotoRow>
  ) => {
    setExtractedRows((prev) =>
      prev
        ? prev.map((r) => {
            if (r.tempId !== tempId) return r;
            const updated = { ...r, ...patch };
            if (patch.name !== undefined) {
              const norm = normalizeName(patch.name);
              const match = items.find((it) => normalizeName(it.name) === norm);
              updated.matchedItemId = match ? match.id : null;
            }
            return updated;
          })
        : null
    );
  };

  const selectedCount = extractedRows
    ? extractedRows.filter((r) => r.selected).length
    : 0;

  const handleConfirmApply = () => {
    if (!extractedRows) return;
    const chosen = extractedRows.filter((r) => r.selected && r.name.trim());
    if (chosen.length === 0) {
      setError('Marca al menos un artículo para cargar.');
      return;
    }
    onApplyRows(chosen, applyMode);
    resetAndClose();
  };

  const destinationOptions: {
    id: PhotoTargetDestination;
    label: string;
    hint: string;
  }[] = [
    {
      id: 'branch1',
      label: settings.branch1Name,
      hint: 'Resta salidas a esta sucursal',
    },
    {
      id: 'branch2',
      label: settings.branch2Name,
      hint: 'Resta salidas a esta sucursal',
    },
    {
      id: 'entrada',
      label: 'Entrada (+)',
      hint: 'Suma mercancía recibida',
    },
    {
      id: 'deposito',
      label: 'Depósito Base',
      hint: 'Actualiza stock inicial',
    },
    {
      id: 'auto',
      label: 'Tabla completa',
      hint: 'Detecta todas las columnas',
    },
  ];

  const activeDestLabel =
    destinationOptions.find((d) => d.id === targetDestination)?.label ||
    settings.branch1Name;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[1px] sm:items-center sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-import-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Camera className="h-5 w-5 text-emerald-700" />
            <h2
              id="photo-import-title"
              className="text-base sm:text-lg font-semibold text-slate-900"
            >
              Sacar foto y cargar inventario
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {!extractedRows ? (
            <>
              {/* Step 1: Target Branch Selector */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-900">
                  1. ¿A qué sucursal o columna quieres cargar la foto?
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {destinationOptions.map((opt) => {
                    const active = targetDestination === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTargetDestination(opt.id);
                          setApplyMode(opt.id === 'deposito' ? 'replace' : 'add');
                        }}
                        className={`flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xs sm:text-sm font-semibold">
                          {opt.label}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Camera & Gallery Triggers */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-900">
                  2. Toma la foto o elige una captura
                </label>

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                />

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    void handleFilesSelected(e.dataTransfer.files);
                  }}
                  className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:scale-[0.99]"
                    >
                      <Camera className="h-5 w-5" />
                      <span>Sacar foto con cámara</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 active:scale-[0.99]"
                    >
                      <ImagePlus className="h-5 w-5 text-slate-700" />
                      <span>Elegir de galería / capturas</span>
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Puedes sacar fotos de notas de entrega, hojas escritas a mano, facturas o capturas de WhatsApp (hasta 5 fotos).
                  </p>
                </div>
              </div>

              {/* Selected Image Previews */}
              {images.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Fotos listas para cargar en {activeDestLabel} ({images.length}/5)
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.name}
                          referrerPolicy="no-referrer"
                          className="h-28 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) =>
                              prev.filter((p) => p.id !== img.id)
                            )
                          }
                          aria-label={`Quitar ${img.name}`}
                          className="absolute right-1.5 top-1.5 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-slate-900/80 text-white hover:bg-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Step 3: Review & Confirm */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {extractedRows.length} artículos leídos · Destino:{' '}
                    {activeDestLabel}
                  </p>
                  <p className="text-xs text-slate-500">
                    Verifica las cantidades antes de cargarlas.
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-1">
                  <button
                    type="button"
                    onClick={() => setApplyMode('add')}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      applyMode === 'add'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sumar a lo de hoy
                  </button>
                  <button
                    type="button"
                    onClick={() => setApplyMode('replace')}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      applyMode === 'replace'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Reemplazar valores
                  </button>
                </div>
              </div>

              {/* Desktop Review Table */}
              <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <th className="w-10 px-3 py-2.5 text-center">Usar</th>
                      <th className="w-28 px-2 py-2.5">Marca</th>
                      <th className="min-w-[180px] px-2 py-2.5">Descripción</th>
                      <th className="w-24 px-2 py-2.5 text-right">Depósito</th>
                      <th className="w-24 px-2 py-2.5 text-right text-emerald-800">
                        Entrada (+)
                      </th>
                      <th className="w-28 px-2 py-2.5 text-right">
                        {settings.branch1Name}
                      </th>
                      <th className="w-28 px-2 py-2.5 text-right">
                        {settings.branch2Name}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {extractedRows.map((row) => (
                      <tr
                        key={row.tempId}
                        className={row.selected ? 'bg-white' : 'bg-slate-50 opacity-60'}
                      >
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                selected: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.brand}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                brand: e.target.value.toUpperCase(),
                              })
                            }
                            className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-medium uppercase text-slate-800"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                name: e.target.value.toUpperCase(),
                              })
                            }
                            className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-medium uppercase text-slate-900"
                          />
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {row.matchedItemId
                              ? 'Coincide con artículo existente'
                              : 'Se agregará como artículo nuevo'}
                          </p>
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            placeholder="—"
                            value={row.deposito === null ? '' : row.deposito}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                deposito:
                                  e.target.value === ''
                                    ? null
                                    : Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded border border-slate-200 px-2 py-1 text-right font-mono tabular-nums text-slate-900"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={row.entrada}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                entrada: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded border border-slate-200 px-2 py-1 text-right font-mono tabular-nums text-emerald-800"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={row.branch1}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                branch1: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className={`w-full rounded border px-2 py-1 text-right font-mono tabular-nums ${
                              targetDestination === 'branch1'
                                ? 'border-amber-400 bg-amber-50 font-semibold text-amber-950'
                                : 'border-slate-200 text-slate-900'
                            }`}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={row.branch2}
                            onChange={(e) =>
                              updateRowField(row.tempId, {
                                branch2: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className={`w-full rounded border px-2 py-1 text-right font-mono tabular-nums ${
                              targetDestination === 'branch2'
                                ? 'border-sky-400 bg-sky-50 font-semibold text-sky-950'
                                : 'border-slate-200 text-slate-900'
                            }`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Android / Mobile Review Cards */}
              <div className="space-y-2.5 md:hidden">
                {extractedRows.map((row) => (
                  <div
                    key={row.tempId}
                    className={`rounded-xl border p-3.5 ${
                      row.selected
                        ? 'border-slate-200 bg-white'
                        : 'border-slate-200 bg-slate-50 opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        onChange={(e) =>
                          updateRowField(row.tempId, {
                            selected: e.target.checked,
                          })
                        }
                        className="mt-1 h-5 w-5 rounded border-slate-300 text-emerald-700"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) =>
                            updateRowField(row.tempId, {
                              name: e.target.value.toUpperCase(),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-semibold uppercase text-slate-900"
                        />
                        <p className="text-[11px] text-slate-500">
                          {row.brand} ·{' '}
                          {row.matchedItemId
                            ? 'Artículo existente'
                            : 'Artículo nuevo'}
                        </p>

                        <div className="grid grid-cols-2 gap-2">
                          {(targetDestination === 'auto' ||
                            targetDestination === 'branch1') && (
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-amber-900">
                                {settings.branch1Name} (-)
                              </label>
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={row.branch1}
                                onChange={(e) =>
                                  updateRowField(row.tempId, {
                                    branch1: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  })
                                }
                                className="h-11 w-full rounded-lg border border-amber-300 bg-amber-50/50 px-3 text-right font-mono text-sm font-semibold tabular-nums text-amber-950"
                              />
                            </div>
                          )}

                          {(targetDestination === 'auto' ||
                            targetDestination === 'branch2') && (
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-sky-900">
                                {settings.branch2Name} (-)
                              </label>
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={row.branch2}
                                onChange={(e) =>
                                  updateRowField(row.tempId, {
                                    branch2: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  })
                                }
                                className="h-11 w-full rounded-lg border border-sky-300 bg-sky-50/50 px-3 text-right font-mono text-sm font-semibold tabular-nums text-sky-950"
                              />
                            </div>
                          )}

                          {(targetDestination === 'auto' ||
                            targetDestination === 'entrada') && (
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-emerald-800">
                                Entrada (+)
                              </label>
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={row.entrada}
                                onChange={(e) =>
                                  updateRowField(row.tempId, {
                                    entrada: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  })
                                }
                                className="h-11 w-full rounded-lg border border-emerald-300 bg-emerald-50/50 px-3 text-right font-mono text-sm font-semibold tabular-nums text-emerald-900"
                              />
                            </div>
                          )}

                          {(targetDestination === 'auto' ||
                            targetDestination === 'deposito') && (
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                                Depósito
                              </label>
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                placeholder="—"
                                value={row.deposito === null ? '' : row.deposito}
                                onChange={(e) =>
                                  updateRowField(row.tempId, {
                                    deposito:
                                      e.target.value === ''
                                        ? null
                                        : Math.max(
                                            0,
                                            Number(e.target.value) || 0
                                          ),
                                  })
                                }
                                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-right font-mono text-sm tabular-nums text-slate-900"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-5 py-4 sm:rounded-b-2xl sm:px-6">
          {extractedRows ? (
            <>
              <button
                type="button"
                onClick={() => setExtractedRows(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tomar otra foto
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="min-h-[44px] rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApply}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <Check className="h-4 w-4" />
                  Cargar en {activeDestLabel} ({selectedCount})
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="hidden text-xs text-slate-500 sm:inline">
                Podrás revisar los números antes de guardarlos.
              </span>
              <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="min-h-[44px] rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={images.length === 0 || isAnalyzing}
                  onClick={() => void handleAnalyze()}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-45 sm:flex-initial"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Leyendo foto...
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" />
                      Leer para {activeDestLabel}
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

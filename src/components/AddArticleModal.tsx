import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BrandColorKey, BrandGroup, InventoryItem } from '../types/inventory';

interface AddArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
  brands: BrandGroup[];
  editingItem?: InventoryItem | null;
  defaultBrandId?: string;
  onSave: (payload: {
    id?: string;
    name: string;
    brandId: string;
    newBrandName?: string;
    newBrandColor?: BrandColorKey;
    deposito: number;
  }) => void;
}

const COLOR_OPTIONS: { key: BrandColorKey; label: string; dot: string }[] = [
  { key: 'violet', label: 'Violeta', dot: 'bg-purple-600' },
  { key: 'amber', label: 'Naranja', dot: 'bg-orange-600' },
  { key: 'lime', label: 'Verde Oliva', dot: 'bg-lime-600' },
  { key: 'cyan', label: 'Turquesa', dot: 'bg-cyan-600' },
  { key: 'blue', label: 'Azul', dot: 'bg-sky-600' },
  { key: 'rose', label: 'Rosa', dot: 'bg-rose-600' },
  { key: 'emerald', label: 'Esmeralda', dot: 'bg-emerald-600' },
  { key: 'slate', label: 'Gris', dot: 'bg-slate-600' },
];

export const AddArticleModal: React.FC<AddArticleModalProps> = ({
  isOpen,
  onClose,
  brands,
  editingItem,
  defaultBrandId,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState('');
  const [isNewBrand, setIsNewBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandColor, setNewBrandColor] = useState<BrandColorKey>('emerald');
  const [deposito, setDeposito] = useState<string>('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingItem) {
      setName(editingItem.name);
      setBrandId(editingItem.brandId);
      setIsNewBrand(false);
      setNewBrandName('');
      setDeposito(String(editingItem.deposito));
    } else {
      setName('');
      const fallbackBrand =
        defaultBrandId && defaultBrandId !== 'all'
          ? defaultBrandId
          : brands[0]?.id || '';
      setBrandId(fallbackBrand);
      setIsNewBrand(brands.length === 0);
      setNewBrandName('');
      setNewBrandColor('emerald');
      setDeposito('0');
    }
  }, [isOpen, editingItem, defaultBrandId, brands]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().toUpperCase();
    if (!cleanName) {
      setError('Escribe la descripción del artículo.');
      return;
    }

    if (isNewBrand) {
      const cleanBrand = newBrandName.trim().toUpperCase();
      if (!cleanBrand) {
        setError('Escribe el nombre de la nueva marca o categoría.');
        return;
      }
      onSave({
        id: editingItem?.id,
        name: cleanName,
        brandId: '',
        newBrandName: cleanBrand,
        newBrandColor,
        deposito: Math.max(0, Number(deposito) || 0),
      });
    } else {
      if (!brandId) {
        setError('Selecciona una marca.');
        return;
      }
      onSave({
        id: editingItem?.id,
        name: cleanName,
        brandId,
        deposito: Math.max(0, Number(deposito) || 0),
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 py-6 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="article-modal-title" className="text-lg font-semibold text-slate-900">
            {editingItem ? 'Editar artículo' : 'Agregar nuevo artículo'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label
              htmlFor="article-name"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Descripción del artículo
            </label>
            <input
              id="article-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: CONVACA LECHON 40KG"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              autoFocus
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="article-brand"
                className="block text-sm font-medium text-slate-700"
              >
                Marca / Categoría
              </label>
              <button
                type="button"
                onClick={() => setIsNewBrand((prev) => !prev)}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                {isNewBrand ? 'Usar marca existente' : '+ Crear nueva marca'}
              </button>
            </div>

            {!isNewBrand ? (
              <select
                id="article-brand"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <input
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="Nombre de la nueva marca (ej: AGROVET)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                />
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">
                    Color identificador de tabla
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_OPTIONS.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setNewBrandColor(c.key)}
                        className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          newBrandColor === c.key
                            ? 'border-slate-900 bg-white text-slate-900 shadow-xs'
                            : 'border-slate-200 bg-white/70 text-slate-600 hover:bg-white'
                        }`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-xs ${c.dot}`} />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="article-deposito"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Cantidad en Depósito
            </label>
            <input
              id="article-deposito"
              type="number"
              min="0"
              value={deposito}
              onChange={(e) => setDeposito(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {editingItem ? 'Guardar cambios' : 'Agregar artículo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

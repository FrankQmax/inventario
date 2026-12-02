import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { BranchSettings } from '../types/inventory';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: BranchSettings;
  onSaveSettings: (next: BranchSettings) => void;
  onResetToDefaults: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onResetToDefaults,
}) => {
  const [branch1Name, setBranch1Name] = useState(settings.branch1Name);
  const [branch2Name, setBranch2Name] = useState(settings.branch2Name);
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [whatsappPhone, setWhatsappPhone] = useState(settings.whatsappPhone);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBranch1Name(settings.branch1Name);
    setBranch2Name(settings.branch2Name);
    setBusinessName(settings.businessName);
    setWhatsappPhone(settings.whatsappPhone);
    setConfirmReset(false);
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      branch1Name: branch1Name.trim() || 'Sucursal Centro',
      branch2Name: branch2Name.trim() || 'Sucursal Plata',
      businessName: businessName.trim() || 'Inventario Diario',
      whatsappPhone: whatsappPhone.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 py-6 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="settings-modal-title" className="text-lg font-semibold text-slate-900">
            Configuración de Sucursales
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label
              htmlFor="cfg-business"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nombre del negocio o depósito
            </label>
            <input
              id="cfg-business"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cfg-b1"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Nombre Sucursal 1
              </label>
              <input
                id="cfg-b1"
                type="text"
                value={branch1Name}
                onChange={(e) => setBranch1Name(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-b2"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Nombre Sucursal 2
              </label>
              <input
                id="cfg-b2"
                type="text"
                value={branch2Name}
                onChange={(e) => setBranch2Name(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cfg-phone"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              WhatsApp predeterminado (opcional)
            </label>
            <input
              id="cfg-phone"
              type="tel"
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="Ej: 584121234567"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Restaurar lista inicial de las imágenes
                </p>
                <p className="text-xs text-slate-500">
                  Vuelve a cargar los 46 artículos iniciales de Convaca, Procria, Tunas, Trinidad, Protinal y Super S.
                </p>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar
                </button>
              ) : (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetToDefaults();
                      onClose();
                    }}
                    className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>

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
              Guardar configuración
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

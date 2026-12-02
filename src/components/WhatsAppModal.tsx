import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { BrandGroup, BranchSettings, InventoryItem } from '../types/inventory';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  WhatsAppReportMode,
} from '../utils/inventoryUtils';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  brands: BrandGroup[];
  items: InventoryItem[];
  settings: BranchSettings;
  initialMode?: WhatsAppReportMode;
  initialBrandFilter?: string;
  customMessageOverride?: string | null;
  onSavePhone?: (phone: string) => void;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  isOpen,
  onClose,
  brands,
  items,
  settings,
  initialMode = 'movements',
  initialBrandFilter = 'all',
  customMessageOverride = null,
  onSavePhone,
}) => {
  const [mode, setMode] = useState<WhatsAppReportMode>(initialMode);
  const [brandFilter, setBrandFilter] = useState<string>(initialBrandFilter);
  const [phone, setPhone] = useState<string>(settings.whatsappPhone || '');
  const [messageText, setMessageText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setBrandFilter(initialBrandFilter);
    setPhone(settings.whatsappPhone || '');
    setCopied(false);
  }, [isOpen, initialMode, initialBrandFilter, settings.whatsappPhone]);

  useEffect(() => {
    if (!isOpen) return;
    if (customMessageOverride) {
      setMessageText(customMessageOverride);
      return;
    }
    const generated = buildWhatsAppMessage({
      brands,
      items,
      settings,
      mode,
      brandFilterId: brandFilter,
    });
    setMessageText(generated);
  }, [isOpen, mode, brandFilter, brands, items, settings, customMessageOverride]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.getElementById(
        'whatsapp-preview-textarea'
      ) as HTMLTextAreaElement | null;
      if (textarea) {
        textarea.select();
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    if (onSavePhone) {
      onSavePhone(val);
    }
  };

  const waHref = buildWhatsAppUrl(phone, messageText);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 py-6 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="h-5 w-5 text-emerald-700" />
            <h2 id="whatsapp-modal-title" className="text-lg font-semibold text-slate-900">
              Enviar inventario por WhatsApp
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {!customMessageOverride && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Tipo de reporte
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('movements')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === 'movements'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Con movimiento
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('all')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Todo completo
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('branch1')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === 'branch1'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Solo {settings.branch1Name}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('branch2')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      mode === 'branch2'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Solo {settings.branch2Name}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="wa-brand-filter"
                  className="mb-1.5 block text-xs font-medium text-slate-600"
                >
                  Filtrar por marca
                </label>
                <select
                  id="wa-brand-filter"
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="all">Todas las marcas</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="wa-phone"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Número de WhatsApp (opcional — déjalo vacío para elegir contacto o grupo en WhatsApp)
            </label>
            <input
              id="wa-phone"
              type="tel"
              value={phone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="Ej: 584121234567 (con código de país, sin +)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="whatsapp-preview-textarea"
                className="block text-xs font-medium text-slate-600"
              >
                Vista previa del mensaje (editable antes de enviar)
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {messageText.length} caracteres
              </span>
            </div>
            <textarea
              id="whatsapp-preview-textarea"
              rows={11}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-4 rounded-b-xl">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                <span>Mensaje copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-600" />
                <span>Copiar texto</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cerrar
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <span>Abrir en WhatsApp</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

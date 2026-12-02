import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        <span>Instalar App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 text-slate-600" />
        <span className="hidden sm:inline">App Android</span>
        <span className="sm:hidden">Instalar</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 py-6 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h3
                id="pwa-guide-title"
                className="text-base font-semibold text-slate-900"
              >
                {isIOS
                  ? 'Instalar en iPhone / iPad'
                  : 'Instalar como App en Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-slate-600">
                <li>1. Abre esta página en Safari.</li>
                <li>
                  2. Toca el botón <strong>Compartir</strong> en la barra
                  inferior.
                </li>
                <li>
                  3. Selecciona <strong>Agregar a pantalla de inicio</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-slate-600">
                <li>1. Abre el enlace de la aplicación en Google Chrome en tu Android.</li>
                <li>
                  2. Toca el menú de tres puntos (<strong>⋮</strong>) arriba a la
                  derecha.
                </li>
                <li>
                  3. Toca <strong>Instalar aplicación</strong> o{' '}
                  <strong>Agregar a la pantalla principal</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ClipboardCheck,
  LayoutGrid,
  MessageCircle,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { AddArticleModal } from './components/AddArticleModal';
import { ClosingSummaryModal } from './components/ClosingSummaryModal';
import { ClosingsView } from './components/ClosingsView';
import { InventoryTable } from './components/InventoryTable';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  ExtractedPhotoRow,
  PhotoApplyMode,
  PhotoImportModal,
  PhotoTargetDestination,
} from './components/PhotoImportModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsModal } from './components/SettingsModal';
import { WhatsAppModal } from './components/WhatsAppModal';
import {
  DEFAULT_BRANCH_SETTINGS,
  INITIAL_BRANDS,
  INITIAL_ITEMS,
} from './data/initialInventory';
import {
  ActiveView,
  BrandColorKey,
  BrandGroup,
  BranchSettings,
  DailyClosingRecord,
  InventoryItem,
} from './types/inventory';
import {
  formatBranchTitle,
  formatShortDate,
  getItemTotal,
  WhatsAppReportMode,
} from './utils/inventoryUtils';

const STORAGE_KEYS = {
  brands: 'agro_inv_brands_v1',
  items: 'agro_inv_items_v1',
  settings: 'agro_inv_settings_v1',
  closings: 'agro_inv_closings_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [brands, setBrands] = useState<BrandGroup[]>(() =>
    loadFromStorage(STORAGE_KEYS.brands, INITIAL_BRANDS)
  );
  const [items, setItems] = useState<InventoryItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.items, INITIAL_ITEMS)
  );
  const [settings, setSettings] = useState<BranchSettings>(() => {
    const stored = loadFromStorage(
      STORAGE_KEYS.settings,
      DEFAULT_BRANCH_SETTINGS
    );
    return {
      ...stored,
      branch1Name:
        stored.branch1Name === 'FRANK'
          ? 'Sucursal Centro'
          : stored.branch1Name,
      branch2Name:
        stored.branch2Name === 'KILEO'
          ? 'Sucursal Plata'
          : stored.branch2Name,
    };
  });
  const [closings, setClosings] = useState<DailyClosingRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.closings, [])
  );

  const [activeView, setActiveView] = useState<ActiveView>('general');
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('all');
  const [onlyMovements, setOnlyMovements] = useState(false);

  // Modals
  const [articleModalOpen, setArticleModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [modalDefaultBrandId, setModalDefaultBrandId] = useState<string>('all');

  const [whatsAppOpen, setWhatsAppOpen] = useState(false);
  const [whatsAppInitialMode, setWhatsAppInitialMode] =
    useState<WhatsAppReportMode>('movements');
  const [whatsAppCustomText, setWhatsAppCustomText] = useState<string | null>(
    null
  );

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [photoImportOpen, setPhotoImportOpen] = useState(false);
  const [activeClosingSummary, setActiveClosingSummary] =
    useState<DailyClosingRecord | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.brands, JSON.stringify(brands));
    } catch {
      // Ignore storage quota errors
    }
  }, [brands]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.closings, JSON.stringify(closings));
    } catch {
      // Ignore storage quota errors
    }
  }, [closings]);

  const summary = useMemo(() => {
    let totalDep = 0;
    let totalEnt = 0;
    let totalB1 = 0;
    let totalB2 = 0;
    let totalFinal = 0;
    let movedCount = 0;

    for (const it of items) {
      totalDep += it.deposito;
      totalEnt += it.entrada;
      totalB1 += it.branch1;
      totalB2 += it.branch2;
      totalFinal += getItemTotal(it);
      if (it.entrada > 0 || it.branch1 > 0 || it.branch2 > 0) {
        movedCount += 1;
      }
    }

    return {
      totalDep,
      totalEnt,
      totalB1,
      totalB2,
      totalOut: totalB1 + totalB2,
      totalFinal,
      movedCount,
    };
  }, [items]);

  const handleUpdateField = (
    itemId: string,
    field: 'deposito' | 'entrada' | 'branch1' | 'branch2',
    value: number
  ) => {
    const today = formatShortDate();
    let targetBrandId = '';

    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        targetBrandId = it.brandId;
        return { ...it, [field]: value, updatedAt: today };
      })
    );

    if (targetBrandId) {
      setBrands((prev) =>
        prev.map((b) =>
          b.id === targetBrandId ? { ...b, updatedAt: today } : b
        )
      );
    }
  };

  const handleSaveArticle = (payload: {
    id?: string;
    name: string;
    brandId: string;
    newBrandName?: string;
    newBrandColor?: BrandColorKey;
    deposito: number;
  }) => {
    const today = formatShortDate();
    let resolvedBrandId = payload.brandId;

    if (payload.newBrandName) {
      const existing = brands.find(
        (b) => b.name.toUpperCase() === payload.newBrandName!.toUpperCase()
      );
      if (existing) {
        resolvedBrandId = existing.id;
      } else {
        const newId = `brand-${Date.now()}`;
        const newBrand: BrandGroup = {
          id: newId,
          name: payload.newBrandName,
          color: payload.newBrandColor || 'emerald',
          updatedAt: today,
        };
        setBrands((prev) => [...prev, newBrand]);
        resolvedBrandId = newId;
      }
    }

    if (payload.id) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === payload.id
            ? {
                ...it,
                name: payload.name,
                brandId: resolvedBrandId,
                deposito: payload.deposito,
                updatedAt: today,
              }
            : it
        )
      );
    } else {
      const newItem: InventoryItem = {
        id: `item-${Date.now()}`,
        brandId: resolvedBrandId,
        name: payload.name,
        deposito: payload.deposito,
        entrada: 0,
        branch1: 0,
        branch2: 0,
        updatedAt: today,
      };
      setItems((prev) => [...prev, newItem]);
    }
  };

  const handleDeleteItem = (itemId: string) => {
    setItems((prev) => prev.filter((it) => it.id !== itemId));
  };

  const handleApplyClosing = () => {
    const now = new Date();
    const dateLabel = formatShortDate(now);
    const brandMap = new Map(brands.map((b) => [b.id, b.name]));

    const record: DailyClosingRecord = {
      id: `close-${Date.now()}`,
      dateLabel,
      closedAtISO: now.toISOString(),
      branch1Name: settings.branch1Name,
      branch2Name: settings.branch2Name,
      totals: {
        depositoInicial: summary.totalDep,
        entrada: summary.totalEnt,
        branch1: summary.totalB1,
        branch2: summary.totalB2,
        totalFinal: summary.totalFinal,
      },
      items: items.map((it) => ({
        id: it.id,
        brandName: brandMap.get(it.brandId) || '',
        name: it.name,
        depositoInicial: it.deposito,
        entrada: it.entrada,
        branch1: it.branch1,
        branch2: it.branch2,
        totalFinal: getItemTotal(it),
      })),
    };

    setClosings((prev) => [record, ...prev]);

    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        deposito: getItemTotal(it),
        entrada: 0,
        branch1: 0,
        branch2: 0,
        updatedAt: dateLabel,
      }))
    );

    setBrands((prev) => prev.map((b) => ({ ...b, updatedAt: dateLabel })));
    setActiveClosingSummary(record);
  };

  const handleClearTodayMovements = () => {
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        entrada: 0,
        branch1: 0,
        branch2: 0,
      }))
    );
  };

  const handleOpenWhatsAppCurrent = () => {
    setWhatsAppCustomText(null);
    if (activeView === 'branch1') {
      setWhatsAppInitialMode('branch1');
    } else if (activeView === 'branch2') {
      setWhatsAppInitialMode('branch2');
    } else {
      setWhatsAppInitialMode(summary.movedCount > 0 ? 'movements' : 'all');
    }
    setWhatsAppOpen(true);
  };

  const handleShareClosingWhatsApp = (record: DailyClosingRecord) => {
    const movedItems = record.items.filter(
      (it) => it.entrada > 0 || it.branch1 > 0 || it.branch2 > 0
    );
    const itemsToShare = movedItems.length > 0 ? movedItems : record.items;

    const lines: string[] = [
      `*CIERRE DEL DÍA (${record.dateLabel})*`,
      '',
    ];
    for (const it of itemsToShare) {
      const parts: string[] = [`Dep: ${it.depositoInicial}`];
      if (it.entrada > 0) parts.push(`Ent: +${it.entrada}`);
      if (it.branch1 > 0) parts.push(`${record.branch1Name}: -${it.branch1}`);
      if (it.branch2 > 0) parts.push(`${record.branch2Name}: -${it.branch2}`);
      parts.push(`*Total: ${it.totalFinal}*`);
      lines.push(`• ${it.name} | ${parts.join(' | ')}`);
    }
    lines.push('');
    lines.push('------------------------');
    lines.push(`Depósito Base: ${record.totals.depositoInicial}`);
    if (record.totals.entrada > 0) {
      lines.push(`Entradas (+): +${record.totals.entrada}`);
    }
    lines.push(`${record.branch1Name} (-): ${record.totals.branch1}`);
    lines.push(`${record.branch2Name} (-): ${record.totals.branch2}`);
    lines.push(`*SALDO FINAL: ${record.totals.totalFinal}*`);

    setWhatsAppCustomText(lines.join('\n'));
    setWhatsAppOpen(true);
  };

  const handleResetToDefaults = () => {
    setBrands(INITIAL_BRANDS);
    setItems(INITIAL_ITEMS);
    setSettings(DEFAULT_BRANCH_SETTINGS);
    setBrandFilter('all');
    setSearchQuery('');
    setOnlyMovements(false);
  };

  const handleApplyPhotoRows = (
    rows: ExtractedPhotoRow[],
    mode: PhotoApplyMode
  ) => {
    const today = formatShortDate();
    const palette: BrandColorKey[] = [
      'emerald',
      'blue',
      'violet',
      'amber',
      'cyan',
      'rose',
      'lime',
    ];

    const nextBrands = [...brands];
    const brandByName = new Map(
      nextBrands.map((b) => [b.name.trim().toUpperCase(), b])
    );

    const resolveBrandId = (brandNameRaw: string): string => {
      const clean = (brandNameRaw || 'GENERAL').trim().toUpperCase();
      const existing = brandByName.get(clean);
      if (existing) {
        existing.updatedAt = today;
        return existing.id;
      }
      const newBrand: BrandGroup = {
        id: `brand-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        color: palette[nextBrands.length % palette.length],
        updatedAt: today,
      };
      nextBrands.push(newBrand);
      brandByName.set(clean, newBrand);
      return newBrand.id;
    };

    const nextItems = [...items];
    const itemById = new Map(nextItems.map((it) => [it.id, it]));

    for (const row of rows) {
      const targetBrandId = resolveBrandId(row.brand);
      const matched = row.matchedItemId
        ? itemById.get(row.matchedItemId)
        : nextItems.find(
            (it) =>
              it.name.trim().toUpperCase() === row.name.trim().toUpperCase()
          );

      if (matched) {
        const idx = nextItems.findIndex((it) => it.id === matched.id);
        if (idx !== -1) {
          const prev = nextItems[idx];
          if (mode === 'replace') {
            nextItems[idx] = {
              ...prev,
              deposito:
                row.deposito !== null ? row.deposito : prev.deposito,
              entrada: row.entrada,
              branch1: row.branch1,
              branch2: row.branch2,
              updatedAt: today,
            };
          } else {
            nextItems[idx] = {
              ...prev,
              deposito:
                row.deposito !== null && prev.deposito === 0
                  ? row.deposito
                  : prev.deposito,
              entrada: prev.entrada + row.entrada,
              branch1: prev.branch1 + row.branch1,
              branch2: prev.branch2 + row.branch2,
              updatedAt: today,
            };
          }
          itemById.set(matched.id, nextItems[idx]);
        }
      } else {
        const newItem: InventoryItem = {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          brandId: targetBrandId,
          name: row.name.trim().toUpperCase(),
          deposito: row.deposito !== null ? row.deposito : 0,
          entrada: row.entrada,
          branch1: row.branch1,
          branch2: row.branch2,
          updatedAt: today,
        };
        nextItems.push(newItem);
        itemById.set(newItem.id, newItem);
      }
    }

    setBrands(nextBrands);
    setItems(nextItems);
    setActiveView('general');
  };

  const getDefaultPhotoTarget = (): PhotoTargetDestination => {
    if (activeView === 'branch1') return 'branch1';
    if (activeView === 'branch2') return 'branch2';
    return 'branch1';
  };

  const shortBranchLabel = (name: string) =>
    name.replace(/^sucursal\s+/i, '').trim() || name;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:gap-8 sm:px-6 sm:py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('general')}
            className="text-left text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {settings.businessName}
          </button>

          {/* Zone 2: Clean single-line text navigation (Desktop) */}
          <nav
            aria-label="Vistas principales"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveView('general')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'general'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Inventario General
            </button>
            <button
              type="button"
              onClick={() => setActiveView('branch1')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'branch1'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {formatBranchTitle(settings.branch1Name)}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('branch2')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'branch2'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {formatBranchTitle(settings.branch2Name)}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('closings')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'closings'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Cierre del Día
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenWhatsAppCurrent}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Enviar por WhatsApp</span>
              <span className="sm:hidden">WhatsApp</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5 pb-24 sm:space-y-6 sm:px-6 sm:py-6 md:pb-10">
        {/* Page Heading + Quick Context */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              {activeView === 'general' && 'Control de Inventario Diario'}
              {activeView === 'branch1' &&
                `${formatBranchTitle(settings.branch1Name)} — Entradas y Salidas`}
              {activeView === 'branch2' &&
                `${formatBranchTitle(settings.branch2Name)} — Entradas y Salidas`}
              {activeView === 'closings' && 'Cierre Diario e Historial'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {items.length} artículos registrados · {brands.length} marcas ·
              Fecha de trabajo: {formatShortDate()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPhotoImportOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
            >
              <Camera className="h-4 w-4 text-emerald-700" />
              Sacar foto
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setModalDefaultBrandId(brandFilter);
                setArticleModalOpen(true);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Agregar artículo
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Configurar sucursales"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Sucursales</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Summary Strip */}
        <section
          aria-label="Resumen numérico del inventario"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">Depósito Base</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {summary.totalDep}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-emerald-800">
              Entradas Sumadas (+)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
              {summary.totalEnt > 0 ? `+${summary.totalEnt}` : '0'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              Salidas ({settings.branch1Name} / {settings.branch2Name})
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {summary.totalOut > 0 ? `-${summary.totalOut}` : '0'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {settings.branch1Name}: {summary.totalB1} · {settings.branch2Name}:{' '}
              {summary.totalB2}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-slate-500">
              Total Restante
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {summary.totalFinal}
            </p>
          </div>
        </section>

        {activeView === 'closings' ? (
          <ClosingsView
            brands={brands}
            items={items}
            settings={settings}
            closings={closings}
            onApplyClosing={handleApplyClosing}
            onClearTodayMovements={handleClearTodayMovements}
            onDeleteClosingRecord={(id) =>
              setClosings((prev) => prev.filter((c) => c.id !== id))
            }
            onShareClosingWhatsApp={handleShareClosingWhatsApp}
            onShareCurrentWhatsApp={handleOpenWhatsAppCurrent}
            onOpenClosingSummary={(rec) => setActiveClosingSummary(rec)}
          />
        ) : (
          <>
            {/* Workspace Filter & Search Toolbar */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar artículo o marca (ej: PONEDORA, N-15, CERDO)..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOnlyMovements((prev) => !prev)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      onlyMovements
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Solo con movimiento ({summary.movedCount})
                  </button>

                  {summary.movedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveView('closings')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                    >
                      Ir a cierre del día
                    </button>
                  )}
                </div>
              </div>

              {/* Brand Segmented Filter Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                <button
                  type="button"
                  onClick={() => setBrandFilter('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    brandFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Todas las marcas
                </button>
                {brands.map((brand) => (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => setBrandFilter(brand.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      brandFilter === brand.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {brand.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Spreadsheet Grid */}
            <InventoryTable
              brands={brands}
              items={items}
              settings={settings}
              activeView={activeView}
              searchQuery={searchQuery}
              brandFilter={brandFilter}
              onlyMovements={onlyMovements}
              onUpdateField={handleUpdateField}
              onEditItem={(item) => {
                setEditingItem(item);
                setArticleModalOpen(true);
              }}
              onDeleteItem={handleDeleteItem}
              onAddArticleClick={(bId) => {
                setEditingItem(null);
                setModalDefaultBrandId(bId || brandFilter);
                setArticleModalOpen(true);
              }}
            />
          </>
        )}
      </main>

      {/* Modals */}
      <AddArticleModal
        isOpen={articleModalOpen}
        onClose={() => {
          setArticleModalOpen(false);
          setEditingItem(null);
        }}
        brands={brands}
        editingItem={editingItem}
        defaultBrandId={modalDefaultBrandId}
        onSave={handleSaveArticle}
      />

      <WhatsAppModal
        isOpen={whatsAppOpen}
        onClose={() => {
          setWhatsAppOpen(false);
          setWhatsAppCustomText(null);
        }}
        brands={brands}
        items={items}
        settings={settings}
        initialMode={whatsAppInitialMode}
        initialBrandFilter={brandFilter}
        customMessageOverride={whatsAppCustomText}
        onSavePhone={(phone) =>
          setSettings((prev) => ({ ...prev, whatsappPhone: phone }))
        }
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSaveSettings={setSettings}
        onResetToDefaults={handleResetToDefaults}
      />

      <PhotoImportModal
        isOpen={photoImportOpen}
        onClose={() => setPhotoImportOpen(false)}
        brands={brands}
        items={items}
        settings={settings}
        defaultTarget={getDefaultPhotoTarget()}
        onApplyRows={handleApplyPhotoRows}
      />

      <ClosingSummaryModal
        record={activeClosingSummary}
        onClose={() => setActiveClosingSummary(null)}
        onShareWhatsApp={(rec) => {
          setActiveClosingSummary(null);
          handleShareClosingWhatsApp(rec);
        }}
      />

      {/* Android Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Navegación rápida móvil"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveView('general')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeView === 'general' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <LayoutGrid className="h-5 w-5" />
          <span className="truncate max-w-[64px]">General</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('branch1')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeView === 'branch1' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <Store className="h-5 w-5" />
          <span className="truncate max-w-[64px]">
            {shortBranchLabel(settings.branch1Name)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPhotoImportOpen(true)}
          className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-emerald-700"
        >
          <span className="flex h-9 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
            <Camera className="h-5 w-5" />
          </span>
          <span>Foto</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('branch2')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeView === 'branch2' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <Store className="h-5 w-5" />
          <span className="truncate max-w-[64px]">
            {shortBranchLabel(settings.branch2Name)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('closings')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeView === 'closings' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <ClipboardCheck className="h-5 w-5" />
          <span className="truncate max-w-[64px]">Cierre</span>
        </button>
      </nav>

      <OfflineIndicator />
    </div>
  );
}

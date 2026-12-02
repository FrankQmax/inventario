import {
  BrandColorKey,
  BrandGroup,
  BranchSettings,
  InventoryItem,
} from '../types/inventory';

export function getItemTotal(item: InventoryItem): number {
  return item.deposito + item.entrada - item.branch1 - item.branch2;
}

export function formatShortDate(date: Date = new Date()): string {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getBrandHeaderStyle(color: BrandColorKey): {
  bg: string;
  text: string;
  border: string;
  swatch: string;
} {
  switch (color) {
    case 'violet':
      return {
        bg: 'bg-purple-50',
        text: 'text-purple-950',
        border: 'border-purple-200/80',
        swatch: 'bg-purple-700',
      };
    case 'amber':
      return {
        bg: 'bg-orange-50',
        text: 'text-orange-950',
        border: 'border-orange-200/80',
        swatch: 'bg-orange-600',
      };
    case 'lime':
      return {
        bg: 'bg-lime-50',
        text: 'text-lime-950',
        border: 'border-lime-200/80',
        swatch: 'bg-lime-700',
      };
    case 'cyan':
      return {
        bg: 'bg-cyan-50',
        text: 'text-cyan-950',
        border: 'border-cyan-200/80',
        swatch: 'bg-cyan-700',
      };
    case 'blue':
      return {
        bg: 'bg-sky-50',
        text: 'text-sky-950',
        border: 'border-sky-200/80',
        swatch: 'bg-sky-700',
      };
    case 'rose':
      return {
        bg: 'bg-rose-50',
        text: 'text-rose-950',
        border: 'border-rose-200/80',
        swatch: 'bg-rose-700',
      };
    case 'emerald':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-950',
        border: 'border-emerald-200/80',
        swatch: 'bg-emerald-700',
      };
    default:
      return {
        bg: 'bg-slate-100',
        text: 'text-slate-900',
        border: 'border-slate-200',
        swatch: 'bg-slate-700',
      };
  }
}

export type WhatsAppReportMode = 'movements' | 'all' | 'branch1' | 'branch2';

export function formatBranchTitle(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Sucursal';
  return trimmed.toLowerCase().startsWith('sucursal')
    ? trimmed
    : `Sucursal ${trimmed}`;
}

export function buildWhatsAppMessage(params: {
  brands: BrandGroup[];
  items: InventoryItem[];
  settings: BranchSettings;
  mode: WhatsAppReportMode;
  brandFilterId: string;
  dateLabel?: string;
}): string {
  const { brands, items, settings, mode, brandFilterId, dateLabel } = params;
  const dateStr = dateLabel || formatShortDate();
  const b1 = settings.branch1Name || 'Sucursal Centro';
  const b2 = settings.branch2Name || 'Sucursal Plata';

  const targetBrands =
    brandFilterId === 'all'
      ? brands
      : brands.filter((b) => b.id === brandFilterId);

  const lines: string[] = [];

  if (mode === 'branch1') {
    lines.push(`*REPORTE ${formatBranchTitle(b1).toUpperCase()}*`);
    lines.push(`Fecha: ${dateStr}`);
    lines.push('');

    let totalBranch1 = 0;
    let count = 0;

    for (const brand of targetBrands) {
      const brandItems = items.filter(
        (it) => it.brandId === brand.id && it.branch1 > 0
      );
      if (brandItems.length === 0) continue;

      lines.push(`*${brand.name}*`);
      for (const it of brandItems) {
        const total = getItemTotal(it);
        totalBranch1 += it.branch1;
        count += 1;
        lines.push(`• ${it.name}: *-${it.branch1}* (Quedan: ${total})`);
      }
      lines.push('');
    }

    if (count === 0) {
      lines.push(`Sin salidas registradas para ${b1} hoy.`);
    } else {
      lines.push(`*TOTAL ${b1.toUpperCase()}:* ${totalBranch1} unidades`);
    }
    return lines.join('\n').trim();
  }

  if (mode === 'branch2') {
    lines.push(`*REPORTE ${formatBranchTitle(b2).toUpperCase()}*`);
    lines.push(`Fecha: ${dateStr}`);
    lines.push('');

    let totalBranch2 = 0;
    let count = 0;

    for (const brand of targetBrands) {
      const brandItems = items.filter(
        (it) => it.brandId === brand.id && it.branch2 > 0
      );
      if (brandItems.length === 0) continue;

      lines.push(`*${brand.name}*`);
      for (const it of brandItems) {
        const total = getItemTotal(it);
        totalBranch2 += it.branch2;
        count += 1;
        lines.push(`• ${it.name}: *-${it.branch2}* (Quedan: ${total})`);
      }
      lines.push('');
    }

    if (count === 0) {
      lines.push(`Sin salidas registradas para ${b2} hoy.`);
    } else {
      lines.push(`*TOTAL ${b2.toUpperCase()}:* ${totalBranch2} unidades`);
    }
    return lines.join('\n').trim();
  }

  const title =
    mode === 'movements'
      ? '*CIERRE DE INVENTARIO (MOVIMIENTOS DEL DÍA)*'
      : '*INVENTARIO COMPLETO*';

  lines.push(title);
  lines.push(`Fecha: ${dateStr}`);
  lines.push('');

  let grandDep = 0;
  let grandEnt = 0;
  let grandB1 = 0;
  let grandB2 = 0;
  let grandTotal = 0;
  let includedCount = 0;

  for (const brand of targetBrands) {
    const brandItems = items.filter((it) => {
      if (it.brandId !== brand.id) return false;
      if (mode === 'movements') {
        return it.entrada > 0 || it.branch1 > 0 || it.branch2 > 0;
      }
      return true;
    });

    if (brandItems.length === 0) continue;

    lines.push(`*${brand.name}* (${brand.updatedAt || dateStr})`);
    for (const it of brandItems) {
      const total = getItemTotal(it);
      grandDep += it.deposito;
      grandEnt += it.entrada;
      grandB1 += it.branch1;
      grandB2 += it.branch2;
      grandTotal += total;
      includedCount += 1;

      const parts: string[] = [`Dep: ${it.deposito}`];
      if (it.entrada > 0) parts.push(`Ent: +${it.entrada}`);
      if (it.branch1 > 0) parts.push(`${b1}: -${it.branch1}`);
      if (it.branch2 > 0) parts.push(`${b2}: -${it.branch2}`);
      parts.push(`*Total: ${total}*`);

      lines.push(`• ${it.name} | ${parts.join(' | ')}`);
    }
    lines.push('');
  }

  if (includedCount === 0) {
    lines.push('No hay movimientos registrados para mostrar.');
    return lines.join('\n').trim();
  }

  lines.push('------------------------');
  lines.push(`Depósito Base: ${grandDep}`);
  if (grandEnt > 0) lines.push(`Entradas (+): +${grandEnt}`);
  lines.push(`${b1} (-): ${grandB1}`);
  lines.push(`${b2} (-): ${grandB2}`);
  lines.push(`*SALDO TOTAL RESTANTE: ${grandTotal}*`);

  return lines.join('\n').trim();
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(text);
  if (digits.length > 0) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export type BrandColorKey =
  | 'violet'
  | 'amber'
  | 'lime'
  | 'cyan'
  | 'blue'
  | 'rose'
  | 'emerald'
  | 'slate';

export interface BrandGroup {
  id: string;
  name: string;
  color: BrandColorKey;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  brandId: string;
  name: string;
  deposito: number;
  entrada: number;
  branch1: number; // Default: FRANK
  branch2: number; // Default: KILEO
  updatedAt: string;
}

export interface BranchSettings {
  branch1Name: string;
  branch2Name: string;
  whatsappPhone: string;
  businessName: string;
}

export interface DailyClosingItemSnapshot {
  id: string;
  brandName: string;
  name: string;
  depositoInicial: number;
  entrada: number;
  branch1: number;
  branch2: number;
  totalFinal: number;
}

export interface DailyClosingRecord {
  id: string;
  dateLabel: string;
  closedAtISO: string;
  branch1Name: string;
  branch2Name: string;
  totals: {
    depositoInicial: number;
    entrada: number;
    branch1: number;
    branch2: number;
    totalFinal: number;
  };
  items: DailyClosingItemSnapshot[];
}

export type ActiveView = 'general' | 'branch1' | 'branch2' | 'closings';

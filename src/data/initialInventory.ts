import { BrandGroup, BranchSettings, InventoryItem } from '../types/inventory';

export const DEFAULT_BRANCH_SETTINGS: BranchSettings = {
  branch1Name: 'Sucursal Centro',
  branch2Name: 'Sucursal Plata',
  whatsappPhone: '',
  businessName: 'Inventario Diario',
};

export const INITIAL_BRANDS: BrandGroup[] = [
  { id: 'convaca', name: 'CONVACA', color: 'violet', updatedAt: '2/12/2026' },
  { id: 'procria', name: 'PROCRIA', color: 'amber', updatedAt: '2/12/2026' },
  { id: 'tunas', name: 'TUNAS', color: 'lime', updatedAt: '2/11/2026' },
  { id: 'trinidad', name: 'TRINIDAD', color: 'cyan', updatedAt: '2/12/2026' },
  { id: 'protinal', name: 'PROTINAL', color: 'blue', updatedAt: '2/11/2026' },
  { id: 'super-s', name: 'SUPER S', color: 'rose', updatedAt: '2/11/2026' },
];

export const INITIAL_ITEMS: InventoryItem[] = [
  // CONVACA
  { id: 'conv-1', brandId: 'convaca', name: 'CONVACA N-15 20KG', deposito: 80, entrada: 0, branch1: 30, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-2', brandId: 'convaca', name: 'CONVACA GENERICO 20KG', deposito: 2, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-3', brandId: 'convaca', name: 'CONVACA N-15 35KG', deposito: 208, entrada: 0, branch1: 100, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-4', brandId: 'convaca', name: 'CONVACA P2 40KG', deposito: 126, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-5', brandId: 'convaca', name: 'CONVACA CERDO GENERICO 35KG', deposito: 250, entrada: 0, branch1: 50, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-6', brandId: 'convaca', name: 'CONVACA PONEDORA ESPECIAL', deposito: 70, entrada: 0, branch1: 20, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-7', brandId: 'convaca', name: 'CONVACA N-15 PLUS 35GR', deposito: 176, entrada: 0, branch1: 50, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-8', brandId: 'convaca', name: 'CONVACA P1 40KG', deposito: 152, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-9', brandId: 'convaca', name: 'CONVACA PONEDORA PATIO', deposito: 16, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-10', brandId: 'convaca', name: 'CONVACA HOLTEN', deposito: 66, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-11', brandId: 'convaca', name: 'CONAVE P1', deposito: 7, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-12', brandId: 'convaca', name: 'CONAVE P2', deposito: 146, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'conv-13', brandId: 'convaca', name: 'CONVACA P2 20KG', deposito: 88, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },

  // PROCRIA
  { id: 'proc-1', brandId: 'procria', name: 'PROCRIA CRECIMIENTO PORCINO', deposito: 96, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-2', brandId: 'procria', name: 'PROCRIA MULTICERDO', deposito: 146, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-3', brandId: 'procria', name: 'PROCRIA VACUNO EN GENERAL', deposito: 17, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-4', brandId: 'procria', name: 'PROCRIA BASE RUMIANTE', deposito: 30, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-5', brandId: 'procria', name: 'PROCRIA BASE CERDO', deposito: 63, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-6', brandId: 'procria', name: 'PROCRIA ENGORDE PORCINO', deposito: 23, entrada: 0, branch1: 20, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-7', brandId: 'procria', name: 'PROCRIA MULTIPONEDORA', deposito: 50, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-8', brandId: 'procria', name: 'PROCRIA MULTIPOLLO', deposito: 124, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-9', brandId: 'procria', name: 'PROCRIA VACA LECHERA', deposito: 93, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },
  { id: 'proc-10', brandId: 'procria', name: 'PROCRIA TORO DE CEBA', deposito: 0, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },

  // TUNAS
  { id: 'tuna-1', brandId: 'tunas', name: 'TUNAS CERDO ENGORDE', deposito: 24, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-2', brandId: 'tunas', name: 'TUNAS POLLO INICIADOR', deposito: 69, entrada: 0, branch1: 40, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-3', brandId: 'tunas', name: 'TUNAS CERDO INICIADOR', deposito: 22, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-4', brandId: 'tunas', name: 'TUNAS POLLO TERMINADOR', deposito: 28, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-5', brandId: 'tunas', name: 'TUNAS CERDO DESARROLLO', deposito: 33, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-6', brandId: 'tunas', name: 'TUNAS PONEDORA 1', deposito: 303, entrada: 0, branch1: 50, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-7', brandId: 'tunas', name: 'TUNAS MULTIPROPOSITO', deposito: 40, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-8', brandId: 'tunas', name: 'TUNAS PONEDORA 2', deposito: 161, entrada: 0, branch1: 50, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'tuna-9', brandId: 'tunas', name: 'CERDO LACTANTE', deposito: 6, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },

  // TRINIDAD
  { id: 'trin-1', brandId: 'trinidad', name: 'PONEDORA LA TRINIDAD', deposito: 64, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/12/2026' },

  // PROTINAL
  { id: 'prot-1', brandId: 'protinal', name: 'PROTINAL VACARINA 17% ESPECIAL 40KG', deposito: 90, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'prot-2', brandId: 'protinal', name: 'PROTINAL POLLARINA 2A 40KG', deposito: 27, entrada: 0, branch1: 20, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'prot-3', brandId: 'protinal', name: 'PROTINAL POLLARINA 3A 40KG', deposito: 62, entrada: 0, branch1: 20, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'prot-4', brandId: 'protinal', name: 'PROTINAL PONARINA 40KG', deposito: 483, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'prot-5', brandId: 'protinal', name: 'PROTINAL BOVINO II 35KG', deposito: 117, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'prot-6', brandId: 'protinal', name: 'PROTINAL CERDARINA 2G 40KG', deposito: 20, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'prot-7', brandId: 'protinal', name: 'PROTINAL CERDARINA 3G 40KG', deposito: 62, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },

  // SUPER S
  { id: 'sups-1', brandId: 'super-s', name: 'SUPER S POLLO TERMINADOR 40KG', deposito: 17, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'sups-2', brandId: 'super-s', name: 'SUPER S POLLO INICIADOR 40KG', deposito: 37, entrada: 0, branch1: 20, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'sups-3', brandId: 'super-s', name: 'SUPER S PONEDORA ESPECIAL 40KG', deposito: 41, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'sups-4', brandId: 'super-s', name: 'SUPER S CERDO CRECIMIENTO 40KG', deposito: 49, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'sups-5', brandId: 'super-s', name: 'SUPER S CERDO ENGORDE 40KG', deposito: 0, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
  { id: 'sups-6', brandId: 'super-s', name: 'SUPER S GUARDIAN 18KG', deposito: 9, entrada: 0, branch1: 0, branch2: 0, updatedAt: '2/11/2026' },
];

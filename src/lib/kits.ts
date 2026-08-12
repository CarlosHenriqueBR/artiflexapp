/**
 * Catálogo ARTICUFLEX — variação "Gotas", custo unitário R$ 13,00.
 * Os IDs são exatamente os mesmos do seu cadastro atual.
 */
export type Kit = {
  id: string;
  name: string;
  units: number;
  cost: number;
  price: number;
  sort: number;
};

export const KITS: Kit[] = [
  { id: 'a68a9d54', name: '1 GOTA', units: 1, cost: 13, price: 197, sort: 1 },
  { id: 'b00950a9', name: '2 GOTAS', units: 2, cost: 26, price: 247, sort: 2 },
  { id: '8cecccd9', name: '5 GOTAS', units: 5, cost: 65, price: 397, sort: 3 },
  { id: '2490b424', name: '8 GOTAS', units: 8, cost: 104, price: 597, sort: 4 },
  { id: 'd690237e', name: 'TRATAMENTO 10 MESES (PROMOCIONAL)', units: 10, cost: 130, price: 597, sort: 5 },
  { id: '932dbeed', name: 'TRATAMENTO 12 MESES', units: 12, cost: 156, price: 697, sort: 6 },
];

export const PRODUTO = {
  nome: 'ARTICUFLEX',
  variacao: 'Gotas',
  custoUnitario: 13,
};

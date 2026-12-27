export type Product = { name: string; detail: string; price: number };
export type SearchResult = { items: Product[]; total: number };

const rows: [string, string, number][] = [
  ["Alpine tent", "2 people, 1.9 kg", 289],
  ["Insulated bottle", "750 ml, steel", 32],
  ["Sleeping bag", "Comfort to 2 °C", 145],
  ["Gas stove", "Folding, 85 g", 48],
  ["Trail backpack", "45 litres", 164],
  ["Wool blanket", "130 × 180 cm", 72],
  ["Headlamp", "350 lumens, USB-C", 39],
  ["Family tent", "5 people, 7.2 kg", 420],
  ["Clip lamp", "Magnetic base", 18],
  ["Enamel mug", "350 ml", 14],
  ["Folding table", "Aluminium, 60 cm", 88],
  ["Table lamp", "Dimmable, 40 h", 54],
  ["Tarp", "3 × 3 m, ripstop", 96],
  ["Wood stove", "Titanium, 410 g", 119],
  ["Rope", "10 mm, 30 m", 61],
  ["Tent footprint", "For 2-person tents", 35],
  ["Rain shell", "Three-layer", 210],
  ["Water filter", "0.1 micron", 44],
  ["Trekking poles", "Carbon, pair", 98],
  ["Camp chair", "Holds 120 kg", 67],
  ["Tent pegs", "Set of 10, steel", 16],
  ["Stove windshield", "Folds flat", 21],
  ["First aid kit", "42 pieces", 29],
  ["Oil lamp", "Brass, 24 cm", 46],
];

export const catalog: Product[] = rows.map(([name, detail, price]) => ({ name, detail, price }));

export function searchCatalog(query: string, limit = 4): SearchResult {
  const words = query.trim().toLowerCase();
  const matches = catalog.filter((p) => p.name.toLowerCase().includes(words));
  return { items: matches.slice(0, limit), total: matches.length };
}

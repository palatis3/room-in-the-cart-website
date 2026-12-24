// Match the names used by the built-in shopping tools. Unrecognized foods stay unassigned.
const groups = {
  'en-US': {
    'Produce': ['Russet potatoes', 'Fresh tomatoes', 'Tomatoes', 'Limes', 'Spinach'],
    'Meat & poultry': ['Boneless chicken thighs'],
    'Frozen': ['Frozen broccoli florets', 'Frozen corn'],
    'Canned food': ['Black beans (15 oz can)', 'Black beans (15 oz cans)', 'White beans (15 oz can)', 'Diced tomatoes (14.5 oz can)', 'Black beans'],
    'Bakery': ['Flour tortillas', 'Tortillas'],
    'Dairy & eggs': ['Cheddar', 'Eggs', 'Plain yogurt', 'Milk', 'Milk (half-gallon cartons)'],
    'Dry beans': ['Dry beans'],
    'Grains': ['Uncooked rice', 'Dry long-grain rice', 'Dry pasta shells', 'Rice', 'Rice (1 lb bags)'],
    'Cereal': ['Oats', 'Rolled oats'],
    'Spices': ['Oregano'],
  },
  'es-MX': {
    'Frutas y verduras': ['Cebolla', 'Calabacita', 'Jitomate', 'Jitomates', 'Jitomate por pieza', 'Zanahoria', 'Nopales', 'Limones', 'Espinacas'],
    'Carnicería': ['Pechuga de pollo sin hueso'],
    'Tortillería': ['Tortillas de maíz', 'Tortillas de maíz (paquetes de medio kilo)', 'Tortillas'],
    'Abarrotes': ['Frijoles cocidos y escurridos', 'Frijoles negros (latas)', 'Frijoles negros', 'Frijol seco', 'Arroz crudo', 'Arroz', 'Chipotle adobado', 'Lentejas secas'],
    'Huevo y lácteos': ['Huevo', 'Huevos'],
    'Lácteos': ['Queso fresco', 'Leche', 'Leche (cajas de 1 L)'],
    'Cereales': ['Avena'],
    'Especias': ['Orégano'],
  },
};
const normalize = name => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
const aisles = new Map();
for (const [locale, sections] of Object.entries(groups)) {
  for (const [aisle, foods] of Object.entries(sections)) {
    for (const food of foods) aisles.set(locale + ':' + normalize(food), aisle);
  }
}

export function defaultGroceryAisle(locale, name) {
  return aisles.get(locale + ':' + normalize(name)) || '';
}

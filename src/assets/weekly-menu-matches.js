import {weeks} from './weekly-menu-food.js';

export function starterFoods(locale) {
  return locale === 'es-MX'
    ? [['tortilla', 6], ['queso', 60], ['cebolla', 40]]
    : [['beans', 1], ['tortilla', 4], ['rice', 4]];
}

// Compare usable quantities for one dinner, before rounding shortages to store packs.
export function foodAmounts(foods) {
  const available = new Map();
  for (const [id, amount] of foods) {
    if (amount !== '' && Number.isFinite(Number(amount)) && Number(amount) >= 0) {
      available.set(id, (available.get(id) || 0) + Number(amount));
    }
  }
  return available;
}

// Each menu has a staple egg dinner plus variations. A shared ingredient
// like tortillas shouldn't crowd out other meals with near-identical ideas.
const eggVariations = {
  'en-US': {'spinach-eggs':'spinach', 'egg-quesadillas':'cheddar'},
  'es-MX': {'spinach-eggs':'espinaca', 'tomato-eggs':'jitomatePieza'},
};

export function matchDinners(locale, foods, servings = 2) {
  const available = foodAmounts(foods);
  return weeks[locale].meals.map(([id, title, note, ingredients]) => {
    const missing = [];
    let coverage = 0;
    for (const [food, amount] of ingredients) {
      const required = amount * servings / 2;
      const have = available.get(food) || 0;
      coverage += Math.min(1, have / required);
      if (required > have) missing.push([food, Math.round((required - have) * 1e6) / 1e6]);
    }
    return {id, title, note, missing, coverage: coverage / ingredients.length};
  }).filter(meal => {
    const filling = eggVariations[locale][meal.id];
    return meal.coverage > 0 && (!filling || available.get(filling) > 0 || meal.missing.length <= 1);
  })
    .sort((a, b) => b.coverage - a.coverage || a.missing.length - b.missing.length)
    .slice(0, 2);
}

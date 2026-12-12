import {weeks} from './weekly-menu-food.js';

const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const searchTerms = text => normalize(text).match(/[\p{L}\p{N}]+/gu) || [];

// A search is a request to choose a food in the finder. Amounts and package
// preparations still come from the shopper. Match whole names, including
// modifiers, so "eggplant" or "cooked rice" cannot silently become eggs or dry rice.
const foodNames = {
  'en-US': {
    eggs: ['egg', 'huevo', 'huevos'], rice: ['rice', 'arroz', 'dry rice'],
    broccoli: ['broccoli', 'brócoli'], potato: ['potato', 'potatoes', 'russet potato'],
    beans: ['black beans', 'canned black beans'], whitebeans: ['white beans', 'canned white beans'],
    freshTomato: ['tomato', 'tomatoes', 'fresh tomato'], tomato: ['canned diced tomatoes'],
    corn: ['frozen corn kernels'], chicken: ['chicken thighs'], tortilla: ['flour tortilla'],
    cheddar: ['cheddar cheese'], pasta: ['pasta shells'],
  },
  'es-MX': {
    huevo: ['huevos', 'egg', 'eggs'], arroz: ['arroz', 'rice', 'dry rice'],
    tortilla: ['tortilla de maíz'], frijol: ['frijoles cocidos', 'cooked drained beans'],
    cebolla: ['cebollas', 'onion', 'onions'], calabacita: ['calabacitas'], jitomate: ['jitomates'],
    zanahoria: ['zanahorias', 'carrot', 'carrots'], nopales: ['nopal'],
    lenteja: ['lenteja seca', 'dry lentils'], chipotle: ['chipotles adobados'],
  },
};
const namesByLocale = new Map();
function foodLookup(locale) {
  if (!namesByLocale.has(locale)) {
    const names = new Map();
    for (const [id, label] of weeks[locale].groceries) {
      for (const name of [label, ...(foodNames[locale][id] || [])]) names.set(searchTerms(name).join(' '), id);
    }
    namesByLocale.set(locale, names);
  }
  return namesByLocale.get(locale);
}

const questionWords = new Set('how do does can could would should i we my the a an to of in with is it que puedo podemos como mi mis me el la las los un una de del en con para se al'.split(' '));
export function catalogTerms(query) {
  const words = searchTerms(query);
  const meaningful = words.filter(word => !questionWords.has(word));
  return meaningful.length ? meaningful : words;
}

const mealWords = new Set(('what can could should i we have got do make cook for with using some a an the of my on hand left ' +
  'meal meals recipe recipes ideas dinner tonight from ingredient ingredients find me only just ' +
  'que puedo podemos hacer cocino cocinar preparo preparar con tengo tenemos para cenar cena hoy recetas receta ' +
  'aprovechar ingredientes ingrediente mis unos unas los las un una solo solamente de quedan ' +
  'one two three four five six seven eight nine ten uno dos tres cuatro cinco seis siete ocho nueve diez').split(' '));

function mealSearch(text, locale) {
  const names = foodLookup(locale);
  const parts = text.split(/\s+(?:and|y|e)\s+|[,;+]/u);
  const foods = [];
  let allNamed = true;
  for (const part of parts) {
    const words = searchTerms(part.replace(/\buse up\b/g, ' '));
    // Try the exact grocery label first. Some Spanish food names contain “de”.
    const name = words.filter(word => !mealWords.has(word) && !/^\d+$/.test(word)).join(' ');
    const id = names.get(words.join(' ')) || names.get(name);
    if (id) foods.push(id);
    else allNamed = false;
  }
  const asksForDinner = /\b(what (can|could|should) (i|we) (make|cook)|dinner ideas|meal ideas|recipes? (for|with|using)|dinner (with|from)|que (puedo |podemos )?(cocin\w*|prepar\w*|cenar)|que (puedo |podemos )?hacer con|recetas? (con|para)|cena con|que hay para cenar)\b/.test(text);
  if ((allNamed && foods.length) || asksForDinner || /^(cena|cenar|dinner|aprovechar)$/.test(text)) {
    // A food mentioned as an exclusion or an alternative is not confirmed stock.
    const excludesOrOffers = /\b(no|not|without|except|allerg\w*|sin|menos|salvo|excepto|alerg\w*|or|o)\b/.test(text);
    const ids = excludesOrOffers ? [] : [...new Set(foods)];
    const labels = ids.map(id => weeks[locale].groceries.find(row => row[0] === id)[1].toLocaleLowerCase(locale));
    const foodList = new Intl.ListFormat(locale).format(labels);
    const title = !foodList ? null : locale === 'es-MX'
      ? 'Ver qué cocinar con ' + foodList + ' · Herramienta web gratis'
      : 'Cook with ' + foodList + ' · Free web tool';
    return {ids: ['task-meals', 'what-can-i-make'], action: 'dinner', nativeId: 'what-can-i-make', foods: ids, title};
  }
}

// Specific jobs take precedence over incidental words in examples or plan badges.
// All other queries continue to search the complete bilingual catalog.
const intents = [
  {terms:/^(?:price (?:my |a |the )?(?:grocery |shopping )?list|(?:prices?|cost) (?:for|of) (?:my |a |the )?(?:grocery |shopping )?list|(?:precios?|costo) (?:de|para) (?:mi |la )?lista(?: del super| de compras)?)$/,
    ids:['task-estimate','picked-subtotal','check-spending-cap'],action:'estimate',specific:true},
  {terms:/^(?:(?:my |the )?(?:grocery |shopping )?list (?:is gone|disappeared|is missing)|(?:se borro|desaparecio) (?:mi |la )?lista(?: de compras| del super)?|(?:mi |la )?lista (?:desaparecio|se borro))$/,
    ids:['task-list','recover-records'],action:'listHelp',nativeId:'recover-records',specific:true},
  // Keep app pricing, unit pricing and store comparisons distinct. Match the
  // shopping question before a stray word from a recipe or a plan badge.
  {terms:/^(?:(?:what (?:s|is) (?:the )?)?(?:(?:app|subscription|membership|annual plan|household) (?:price|cost|pricing)|(?:cost|price|pricing) (?:of|for) (?:the |a )?(?:app|subscription|membership|household|yearly plan))|how much (?:is|does) (?:the |a )?(?:app|subscription|membership|household)(?: cost)?|(?:cuanto (?:vale|cuesta|sale)|(?:costo|precio) (?:del?|para)) (?:la |una |el )?(?:app|aplicacion|suscripcion|membresia|plan(?: anual)?|hogar))$/,
    ids:['task-free','task-household','assign-planners','plan-privately'], action:'plans', specific:true},
  {terms:/^(?:(?:how (?:can|do) i |how to )?(?:compare (?:grocery )?prices? (?:at|across|between|in|for) (?:two|2|different) (?:grocery )?stores?|two store price comparison)|(?:como )?comparar (?:los )?precios (?:de|en|entre) (?:(?:dos|2|varias|distintas|diferentes) (?:tiendas|supermercados)|tiendas diferentes))$/,
    ids:['task-secondstore','compare-two-stores','task-calculator'], action:'stores', nativeId:'compare-two-stores', specific:true},
  {terms:/^(?:(?:how to )?compare (?:unit prices?|prices? per (?:kg|kilogram|kilo|pound|lb|oz|ounce|unit))|(?:como )?comparar (?:el |los )?precios? (?:unitarios?|por (?:kg|kilo|kilogramo|gramo|litro|pieza|unidad)))$/,
    ids:['task-calculator','compare-pack-sizes'], action:'packs', nativeId:'compare-pack-sizes', specific:true},
  {terms:/^(?:(?:(?:how (?:can|do) i |how to )?(?:move|transfer|recover)|(?:i )?(?:(?:can t|cant|cannot) find|lost)|where (?:is|s|did)) (?:my |the |a )?(?:saved |browser |web )?(?:shopping |grocery )?lists?(?: go| (?:to|on) (?:my |an? )?(?:(?:new|other) |another )?(?:iphone|phone|device|browser))?|(?:como )?(?:mover|pasar|transferir|recuperar|no encuentro|perdi|donde (?:esta|quedo)) (?:mi |la |mis |las )?listas?(?: del super| de compras)?(?: (?:a|en) (?:mi |un |otro )?(?:nuevo )?(?:telefono|celular|dispositivo|iphone|navegador)(?: nuevo)?)?)$/,
    ids:['task-list','recover-records'], action:'listHelp', nativeId:'recover-records', specific:true},
  // Prefer the named job to incidental words such as "list" in another
  // workflow. Keep the usual ingredient parser for actual food names.
  {terms:/^(?:family meal plann(?:er|ing)|menu (?:semanal familiar|familiar semanal)|planificar (?:las )?comidas en familia)$/,
    ids:['task-household','task-meals','assign-planners','plan-privately'], specific:true},
  {terms:/^(?:meal planning app|(?:weekly )?meal planner(?: with (?:a )?(?:grocery|shopping) list)?|menu (?:semanal|para la semana) con lista (?:de compras|del super)|app para (?:planificar|planear) comidas)$/,
    ids:['task-meals','task-batch','plan-three-dinners','task-household'], specific:true},
  {terms:/^(?:recipes? by ingredients?|recetas? por ingredientes?|que (?:hago de |puedo )?cenar hoy|what to (?:make|cook) for dinner)$/,
    ids:['task-meals','what-can-i-make'], action:'dinner', nativeId:'what-can-i-make', foods:[], specific:true},
  {terms:/^(?:(?:scrambled )?eggs? with tomato(?:es)?|huevos? con (?:jitomates?|tomates?))(?: (?:for two|para dos))?$/,
    ids:['task-recipes','task-scaler','task-library'], action:'sample', specific:true},
  {terms:/^(?:recipe (?:scaler|serving(?: size)? calculator|multiplier)|(?:how to )?(?:halve|double|scale) (?:my |a |the )?recipe|calculadora de (?:porciones|ingredientes)(?: para recetas)?|(?:como )?(?:duplicar|ajustar) (?:una |la )?receta)$/,
    ids:['task-scaler'], action:'scale', specific:true},
  {terms:/^(?:grocery pickup(?: missing items)?|missing (?:groceries|items)(?: in (?:my )?order)?|short (?:pickup|order)|pedido incompleto|(?:mi )?pedido (?:me )?llego incompleto|faltan productos en mi pedido)$/,
    ids:['task-pickup','record-shortages','choose-backup-dinner','track-a-refund'], action:'shortage', specific:true},
  {terms:/^(?:pantry restock|que falta en (?:mi |la )?despensa)$/,
    ids:['restock-staples','task-restock','task-pantry'], webId:'task-restock', specific:true},
  {terms:/^(?:pantry (?:restock|staples)(?: (?:list|checklist))?|restock (?:list|checklist)|(?:lista de )?despensa basica|(?:que )?(?:comprar para|reponer) (?:la )?despensa)$/,
    ids:['task-restock','restock-staples','task-pantry'], action:'restock', specific:true},
  {terms:/^(?:grocery (?:(?:bill|list|cost) )?(?:calculator|estimator)|calculadora de (?:compras|supermercado|gastos del super)|(?:calcular )?(?:el )?gasto del super|lista del super con precios)$/,
    ids:['task-estimate','picked-subtotal','check-spending-cap','task-period'], action:'estimate', specific:true},
  {terms:/^(?:(?:how (?:can i|to) )?share (?:my |a |the )?(?:grocery |shopping )?list on (?:my )?iphone|lista (?:del super|de compras) compartida|(?:como )?compartir (?:mi |la )?lista (?:de compras|del super) en (?:mi )?iphone)$/,
    ids:['task-shared','send-list-copy','shared-grocery-list'], action:'shared', specific:true},
  {terms:/^(?:iphone (?:shopping|grocery) list|(?:grocery|shopping) list (?:app|for iphone)|(?:app para )?lista (?:de compras|del super) (?:para |en )?iphone|app para (?:la )?lista (?:de compras|del super))$/,
    ids:['task-shopping','enter-list','list-by-aisle','task-list'], webId:'task-list', specific:true},
  {terms:/^(?:pantry inventory app|(?:food|freezer) inventory app|app (?:de|para organizar la) despensa)$/,
    ids:['task-food','food-by-location','task-pantry'], webId:'task-pantry', specific:true},
  {terms:/^(?:recetario (?:de cocina|digital|familiar)|organizador de recetas|app para guardar recetas|recipe (?:organizer|keeper|box)(?: app)?)$/,
    ids:['task-library','import-recipe-link','save-recipe-from-photo','task-recipes'], specific:true},
  {terms:/^(?:grocery price (?:history|book|tracker)|historial de precios(?: del super)?)$/,
    ids:['task-pricebook','task-calculator','task-secondstore','grocery-price-book'], specific:true},
  {terms:/^(?:(?:(?:how (?:can|do) i |how to )?(?:share|shop|plan)(?: (?:my |a |the |our )?(?:grocery |shopping )?list)? with )?(?:my |a )?(?:partner|wife|husband|roommate|spouse)|(?:compartir|planear|comprar)(?: (?:la |mi )?lista)? con (?:mi |tu )?(?:pareja|esposa|esposo|roomie))$/,
    ids:['task-shared','send-list-copy','shared-grocery-list','assign-planners'], action:'shared', specific:true},
  {terms:/^(?:(?:how (?:do|can) i )?copy (?:what(?: s|s) left|(?:my |a |the )?(?:grocery |shopping )?list|remaining items)|(?:como )?copiar (?:lo que (?:me )?falta|(?:(?:la|mi) )?lista(?: del super| de compras)?|pendientes))$/,
    ids:['task-shared','task-list','send-list-copy'], action:'shared', specific:true},
  {terms:/^(?:(?:how (?:do|can) i )?save (?:my |a |the )?(?:grocery |shopping )?list|(?:como )?guardar (?:la |mi )?lista(?: del super| de compras)?)$/,
    ids:['task-list','task-shopping','enter-list'], action:'print', specific:true},
  // Common shopper phrases have a short, deliberate result set. Don't let
  // a mention in example copy (e.g. a substitute for oats) outrank a plan.
  {terms:/^(?:subscriptions?|subscribe|membership|pricing|price|precio|plans?|paid|paid plan|how much(?: does it cost)?|family|couple|suscripciones?|suscripcion|suscribirme|membresia|cuanto cuesta|planes|plan de pago|familia|pareja|mi pareja)$/,
    ids:['task-free','task-household','assign-planners','plan-privately'], action:'plans', specific:true},
  {terms:/^(?:food going bad|food spoiling|going bad|about to (?:expire|spoil)|comida por vencer|se va a echar a perder|proximo a vencer|alimentos por caducar)$/,
    ids:['check-a-food-date','printed-package-date'], specific:true},
  {terms:/^(?:reminders?|alerts?|remind me|food reminders?|expiration reminders?|recordatorios?|recordarme|avisos?|alertas?|recordatorios? de (?:caducidad|alimentos))$/,
    ids:['check-a-food-date','copy-reminders','printed-package-date','alerts-shortcuts'], specific:true},
  {terms:/^(?:apple reminders|iphone reminders|recordatorios (de |del )?(iphone|apple))$/,
    ids:['copy-reminders','check-a-food-date'], specific:true},
  {terms:/^(?:(?:how (?:can|do) i )?(?:send|share) (?:my|our|a|the|this) (?:grocery |shopping )?list(?: with .+)?|compartir (?:las )?compras|(?:mandar|enviar|compartir) (mi |una |la )?lista(?: .+)?)$/,
    ids:['task-shared','send-list-copy','shared-grocery-list','assign-planners'], action:'shared', specific:true},
  {terms:/^(?:(?:how to )?compare (?:grocery |food |pack )?prices?|grocery prices|(?:grocery )?price comparison|(?:comparar (?:los )?)?precios del super|comparar (?:los )?precios(?: de paquetes)?|comparacion de precios|precio por kilo)$/,
    ids:['task-calculator','compare-pack-sizes','task-secondstore','task-pricebook','grocery-price-book'], action:'packs', nativeId:'compare-pack-sizes', specific:true},
  {terms:/^(?:cheape(?:r|st) store|cheap store|which store(?: is cheaper)?|two stores|second store|compare stores|tienda (?:mas )?barata|que tienda (?:me )?conviene|dos tiendas|comparar tiendas)$/,
    ids:['task-secondstore','compare-two-stores','task-calculator'], action:'stores', nativeId:'compare-two-stores', specific:true},
  {terms:/\b(?:offline|without (?:a signal|internet|wifi)|no signal|sin (?:internet|conexion|senal|datos|wifi))\b/,
    ids:['task-shopping','task-free','send-list-copy'], action:'offline', specific:true},
  {terms:/^(?:print|printable|print (?:my |the |a )?(?:shopping |grocery )?list|imprimir|imprimir (?:la |mi )?lista(?: del super)?|lista para imprimir)$/,
    ids:['task-list','task-pantry','task-meals','task-estimate'], action:'print', specific:true},
  {terms:/^(?:free (?:web )?tools?|herramientas? (?:web )?(?:gratis|gratuitas?)|calculadoras?)$/,
    ids:['task-list','task-meals','task-pantry','task-estimate','task-calculator','task-secondstore','task-restock','task-scaler'], specific:true},
  {terms:/^(?:preparar la semana|organizar la semana|plan de comidas|planear la semana|menu semanal|weekly meal plan|meal planning|plan my week)$/,
    ids:['task-meals','batch-cooking','prep-calendar','reschedule-dinner'], specific:true},
  {terms:/^(?:que (?:hago|preparo|cocino) con lo que (?:tengo|hay|me queda)|que (?:puedo )?hacer de comer|what to (?:make|cook) with what i have)$/,
    ids:['task-meals','what-can-i-make'], action:'dinner', nativeId:'what-can-i-make', foods:[]},
  {terms:/^(?:pesos?|dollars?|dolares?|mxn|usd|currency|moneda)$/, ids:['language-and-currency','task-estimate'], specific:true},

  {
    terms: /^(?=.*\b(mexico|us|u s|usa|united states|ee uu|estados unidos)\b)(?=.*\b(free|paid|plans?|household|gratis|gratuito|planes|hogar|suscripcion|precio de la app|app pric(?:e|ing))\b)/,
    ids: ['task-free', 'plan-privately', 'assign-planners'], action: 'plans',
  },
  {terms: /^(?:grocery list|shopping list|make (?:a |my )?grocery list|lista (?:del super|de compras)|hacer (?:mi |la )?lista)$/,
    ids: ['enter-list', 'task-list'], webId: 'task-list'},
  {terms: /^(receipts?|tickets?|recibos?)$/, ids: ['review-receipt-photo', 'task-receipt']},
  {terms: /^(pantr(y|ies)|despensas?|alacenas?)$/, ids: ['food-by-location', 'task-pantry'], webId: 'task-pantry'},
  {
    terms: /\b(restore|recover|recuperar|restaurar)\b.*\b(data|records|groceries|backup|pantry|recipes?|grocery list|datos|registros|inventario|respaldo|despensa|recetas?|lista)\b/,
    ids: ['recover-records'],
  },
  {
    terms: /\b(reinstall\w*|reinstal\w*|restore[ds]?|restoring|restaurar|restaura|restauro|new (phone|iphone)|nuevo (telefono|iphone)|(?:telefono|iphone) nuevo|cambie de (telefono|iphone))\b/,
    ids: ['task-household', 'recover-records'], action: 'restore',
  },
  {
    terms: /\b(drafts?|borrador\w*|unsaved|screen lock\w*|phone locks?|phone locked|lock(ed)? (my |the )?(screen|phone)|bloque\w*|ticket pendiente|receipt later|ticket despues|yesterday s receipt|yesterdays receipt|receipt from yesterday|(?:ticket|recibo) de ayer)\b/,
    ids: ['finish-receipt-draft'],
  },
  {
    terms: /\b(coupon|cupon)\b.*\b(expir\w*|venc\w*|caduc\w*)\b|\b(expir\w*|venc\w*|caduc\w*)\b.*\b(coupon|cupon)\b/,
    ids: ['check-a-coupon'],
  },
  {
    terms: /^primero$|\b(use soon|use first|(?:usa(?:r)?|uso|gasta(?:r)?|gasto|consumir|consumo|comer|como|aprovecha(?:r)?) primero|(?:me urge|urge) (?:usar|consumir)|se (?:me )?echa a perder|food safety|safe to eat|still good|check date|revisar fecha|por (vencer|caducar)|todavia (sirve|se puede comer))\b/,
    ids: ['check-a-food-date', 'printed-package-date'],
  },
  {
    terms: /^(?:(?:food|package) )?dates?$|^fechas?(?: de alimentos)?$|\b(expir\w*|caduc\w*|vencimiento|vence\w*|vencid\w*|use by|best (by|before)|sell by|shelf life|fecha del envase|consumo preferente|fecha limite)\b/,
    ids: ['printed-package-date', 'check-a-food-date'],
  },
  {
    terms: /\b(how long (do|does|are|is)|cuanto (dura|duran)|hasta cuando)\b.*\b(keep|last|good|safe|huevo\w*|comida|alimento\w*)\b/,
    ids: ['check-a-food-date', 'printed-package-date'],
  },
  {
    terms: /\b(unit price|price per (egg|pound|kilo|ounce)|precio (por (huevo|kilo|unidad)|unitario)|compare (pack|package) prices|comparar precios de (paquetes|dos paquetes))\b/,
    ids: ['task-calculator', 'compare-pack-sizes'], action: 'packs', nativeId: 'compare-pack-sizes',
  },
  {
    terms: /\b(family|household) (plan|membership|subscription|price|cost)|\b(plan|precio|membresia|suscripcion) (del? (plan )?)?(hogar|familiar)|\b(plan (para )?(la )?familia|family sharing|cost for two adults|cuanto cuesta (el plan|para dos))\b/,
    ids: ['task-free', 'assign-planners', 'task-shared'], action: 'plans',
  },
  {
    terms: /^(share|sharing|compartir|compartida|shared lists|listas compartidas)$|\b(shared|live|share|joint) (grocery |shopping )?(list|shopping)|\b(shop together|shopping together|two shoppers|split the (aisles|list)|lista (del super )?(en (vivo|tiempo real)|compartida)|compartir (la |mi |una )?lista|marcar (los )?productos (juntos|en vivo))\b/,
    ids: ['task-shared', 'shared-grocery-list', 'send-list-copy'], action: 'shared',
  },
  {
    terms: /\b(what('s| s| is) (in|inside) (my |the )?(fridge|freezer|pantry|cupboard)|count (my |the )?pantry|que (me )?(queda|tengo|hay) en (mi |la |el )?(despensa|alacena|refri|congelador))\b/,
    ids: ['food-by-location', 'count-one-shelf', 'task-pantry'], webId: 'task-pantry',
  },
  {
    terms: /\b(edit|update|print) (my |the |a )?pantry( inventory)?\b|\bpantry (inventory|worksheet)\b|\b(editar|actualizar|imprimir) (mi |la |el )?(despensa|inventario)\b|\binventario de (mi |la )?despensa\b/,
    ids: ['task-pantry', 'food-by-location'], action: 'inventory', nativeId: 'food-by-location',
  },
  {
    terms: /\b(leftovers?|sobras?|sobrantes?)\b/,
    ids: ['count-leftovers', 'shared-leftover-portions'],
  },
  {
    terms: /^(?=.*\b(receipts?|tickets?|recibos?)\b)(?=.*\b(scan\w*|review|photo|picture|groceries|unpack\w*|escane\w*|revisar|foto|guardar|despensa)\b)/,
    ids: ['review-receipt-photo', 'task-receipt'],
  },
  {
    terms: /\b(only (the )?(food|groceries)|just (the )?(food|groceries)|solo (la )?comida|solo (los )?alimentos|solo (las )?compras)\b/,
    ids: ['review-receipt-photo'],
  },
];

export function searchIntent(query, locale) {
  const text = normalize(query).trim().replace(/\s+/g, ' ');
  const terms = searchTerms(text).join(' ').replace(/^room in the cart /, '');
  // Offer a published recipe by its own name, without marking its ingredients
  // as on hand or changing any personal amounts in the meal planner.
  if (locale === 'en-US' && /^(?:(?:how to make|recipe for) )?(?:skillet )?(?:black bean )?quesadillas?(?: recipe)?$/.test(terms))
    return {ids:['task-meals'], action:'dinner', specific:true, recipe:'black-bean-quesadillas', title:'Cook black bean quesadillas · Free recipe'};
  if (locale === 'es-MX' && /^(?:(?:como (?:hacer|preparar)|receta de) )?enfrijoladas?(?: con queso(?: fresco)?)?$/.test(terms))
    return {ids:['task-meals'], action:'dinner', specific:true, recipe:'enfrijoladas', title:'Prepara enfrijoladas con queso fresco · Receta gratis'};
  const rule = intents.find(intent => intent.terms.test(terms));
  return rule || mealSearch(text, locale) || {ids: []};
}

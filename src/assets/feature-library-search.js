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

// Shared with the standalone Help page. Keep the page usable without
// requests to the main site. Run node tools/sync-help-questions.mjs after edits.
export function shoppingQuestion(query) {
  // Interpret the job before filtering out short words. In particular,
  // "didn't arrive" and "arrived" are different outcomes.
  const text = query.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const has = re => re.test(text);
  const list = has(/\b(lists?|listas?)\b/);
  const app = has(/\b(app|aplicacion|membership|suscripcion|subscription|membresia|hogar|household)\b/);
  const device = has(/\b(phones?|iphone|devices?|telefonos?|celular(?:es)?|movil|dispositivos?)\b/);
  const browser = has(/\b(browsers?|navegador(?:es)?|safari|chrome|web|website|tabs?|pestana)\b/);
  const purchase = has(/\b(subscriptions?|suscripcion|purchases?|membership|plan|membresia|hogar|household)\b/);
  const receipt = has(/\b(receipts?|tickets?|recibos?|invoices?)\b/);
  const paid = has(/\b(paid|bought|pague|pagamos|compre|pagado|pago)\b/);

  // Separate accepting an invitation from replacing one or buying a plan.
  if (has(/\b(invit\w*|join|unirme)\b/) && has(/\b(mexico|us|usa|united states|ee uu|estados unidos)\b/) &&
      !has(/\b(expir\w*|caduc\w*|venc\w*|resend|reenvi\w*|sign in|codigo|password|code)\b/)) return 'join-household';
  // Leave sign-in, safety, billing disputes, reminders about a subscription,
  // and offline support to their own answers.
  if (has(/\b(codes?|codigos?|otp|refund|reembolso|cancel\w*|privacy|privacidad|report\w*|stolen|robaron|invit\w*|offline|internet|sync\w*|actualiza|renew\w*|renova\w*|charged|cobraron)\b/)) return '';
  if (purchase && has(/\b(reminders?|recordatorio[s]?|aviso[s]?)\b/) && has(/\b(pay\w*|pagar|pago\w*)\b/)) return '';
  if (has(/^(?:como )?(?:puedo )?restaurar (?:mis |las )?compras(?: de la app)?$/)) return 'restore-paid';
  if (purchase && (device || has(/\b(again|twice|otra vez|volver|cambiar|lost|restore|recuperar|restaurar)\b/)) &&
      (paid || has(/\b(restore|restaurar|buy again|volver a comprar\w*)\b/))) return 'restore-paid';
  if (has(/\b(access|acceso|locked|draft|borrador|bloque\w*|unsaved|sin guardar|reinstal\w*)\b/)) return '';

  // Keep a broad request open. An actual list or product question should
  // never be answered with the annual membership price by default.
  const previousPayment = has(/^(?:(?:how much|what) did (?:i|we) pay for|cuanto (?:pague|pagamos) por) .+/);
  if (previousPayment && (purchase || app)) return '';
  if (has(/^(?:prices|precios)$/)) return 'price-options';
  if (has(/^(?:how much (?:is (?:it|this)|does (?:it|this) cost)|what does it cost|cuanto (?:cuesta|vale)|que precio tiene)$/)) return 'app-cost';
  if (has(/\b(annual\w*|year\w*|anual\w*|al ano)\b/) && has(/\b(cost\w*|pay|price|cuanto|cuesta\w*|pagar\w*|precio)\b/) &&
      has(/\b(plan|planning|together|both|membership|household|hogar|junt[ao]s|planea\w*|membresia)\b/) &&
      !receipt && !list && !has(/\b(meals?|comidas?|menus?|groceries|super|dinners?|cenas?)\b/)) return 'app-cost';

  // Interpret plan and sharing questions identically in Features and Help.
  // Keep the product, billing period and location when present.
  const tokens = text.split(' ').filter(word => !/^(?:a|an|the|my|me|i|we|how|can|do|need|is|it|its|to|for|in|of|what|el|la|los|las|mi|mis|un|una|al|del|de|en|para|que|como|se|por|puedo|please)$/.test(word));
  const phrase = tokens.join(' ');
  // A fee can come before or after “sharing my list”. “My shared list”
  // describes the groceries themselves, so leave it to the estimator.
  if (list && !receipt) {
    const sharing = phrase.split(/\b(?:share|sharing|send|sending|compartir|enviar|mandar) (?:grocery |shopping )?(?:lists?|listas?)(?: super| compras)?\b/);
    if (sharing.length === 2) {
      const [before, after] = sharing.map(part => part.trim());
      const fee = /^(?:(?:have |much )?pay|much(?: does)?(?: cost)?|does cost|cost|price)(?: money)?$/.test(before) ||
        /^(?:cuanto (?:cuesta|vale|sale|cobran|pago)|(?:hay |tengo )?pagar|(?:(?:tiene |hay )(?:algun )?|cual es )?(?:costo|precio))(?: dinero)?$/.test(before);
      if (fee && /^(?:mexico|whatsapp|(?:with|con|via) .+)?$/.test(after)) return 'send-copy';
      if (/^(?:much does|does)?$/.test(before) && /^(?:cost(?: money| anything)?|free|tiene (?:algun )?costo|es gratis)$/.test(after)) return 'send-copy';
    }
  }
  if (/^(?:es |sera )?(?:free|gratis|gratuit[oa])$/.test(phrase)) return 'app-cost';
  if (/^(?:much(?: does cost)?|cuanto(?: cuesta| vale)?|(?:es |sera )?(?:free|gratis|gratuit[oa])) (?:mexico|us|usa|u s|united states|ee uu|estados unidos|(?:per )?(?:year|month)|ano|mes)$/.test(phrase)) return 'app-cost';

  // Require both a plan and a pricing or purchase question. Restrict the
  // other words so a meal plan, a refund or an invitation can't match.
  const plan = /^(plan|household|hogar|membership|subscription|membresia|suscripcion|app|aplicacion)$/;
  const price = /^(much|costs?|price|pricing|buy|purchase|subscribe|pay|free|cuanto|cuesta|costara|vale|sale|cobran|precio|costo|comprar|contratar|suscribirme|pagar|gratis|gratuit[oa])$/;
  const detail = /^(does|cant|from|es|sera|puede|desde|cual|tiene|annual|anual|per|year|ano|month|mes|private|privado|store|mexico|us|usa|u|s|united|states|ee|uu|estados|unidos|pesos|mexican|mexicanos|dollars|dolares|mxn|usd)$/;
  if (tokens.some(word => plan.test(word)) && tokens.some(word => price.test(word)) &&
      tokens.every(word => plan.test(word) || price.test(word) || detail.test(word))) return 'app-cost';

  // A dated message isn't a purchase, and a list move isn't a restore.
  const send = has(/\b(send|text|message|share|enviar|manda\w*|mando|envio|mensaje|comparto|compartir)\b/);
  if (list && !receipt && (send || has(/\b(sharing|shared|compart\w*)\b/)) &&
      has(/\b(pantry|cupboard|fridge|alacena|despensa|refri\w*|who sees|who can see|quien ve|quien puede ver)\b/)) return 'list-privacy';
  const remains = has(/\b(still need|whats left|left to buy|unchecked|remaining|falt[ae]n?|pendientes?|por comprar|sin marcar)\b/);
  if (send && !receipt && (remains || (list && has(/\b(free|gratis|gratuit[ao]|without paying|sin pagar|sin costo|without a subscription|sin suscripcion)\b/)))) return 'send-copy';
  const lost = has(/\b(missing|gone|lost|disappeared|vanished|empty|deleted|cant find|cannot find|where did|where is|no (?:veo|sale|aparece|encuentro)|perdi|perdio|perdid[ao]s?|borro|desaparecio|vacia|donde quedo)\b/);
  if (list && !receipt && !purchase && !has(/\b(precios?|prices?|costo|cost)\b/)) {
    const move = has(/\b(move|moving|transfer|restore|switch|bring|paso|pasar|cambio|mover|transferir|restaurar|trasladar)\b/);
    const another = has(/\b(new|another|old|other|different|second|between|onto|otro|otra|nuevo|nueva|anterior|entre|estrene)\b/);
    if (browser && (move || another || lost)) return 'browser-list';
    if (device && (move || another) && !send && !lost) {
      if (has(/\b(app|iphone|saved|guardadas|guardada|guarde|lists|listas)\b/)) return 'phone-list';
      return 'move-list';
    }
    if (lost || has(/\b(restore|restaurar)\b/)) return 'lost-list';
  }
  if (app && !lost && !receipt && !paid &&
      has(/\b(costs?|price|pricing|fee|fees|pay|pagar|cuota|mensualidad|cuestan?|costara|costo|precio|vale|free|gratis|gratuita)\b/)) return 'app-cost';

  if ((receipt || has(/\b(pantry|despensa|alacena|inventario|inventory)\b/)) &&
      has(/\b(fee\w*|delivery cost|shipping|envio|cargo|comision|propina)\b/) &&
      !has(/\b(price history|historial|app|suscripcion|membership|household|hogar)\b/)) return 'receipt-fee';
  const order = has(/\b(orders?|deliver(?:y|ed)|pickup|picked up|pedido[s]?|entrega|entregaron|llegaron|surtieron)\b/);
  const absent = has(/\b(missing|short|incomplete|incomplet[ao]s?|faltan?|faltaron|falto|faltantes?|less than|left out|never arrived|didnt (?:get|arrive|come)|not delivered|werent delivered|not all|no (?:me )?(?:llego|llegaron|recibi|entregaron|surtieron))\b/);
  if (order && absent && !receipt && !has(/\b(email|correo)\b/)) return 'short-order';
  if (receipt && has(/\b(old|past|history|previous\w*|ago|last (week|month|time)|look up|reviewed|pasad[oa]s?|historial|anteriores?|anterior|hace|viejo\w*|revisad[oa]s?)\b/) &&
      !has(/\b(photo|picture|image|camera|scan\w*|foto|imagen|captura|escan\w*|camara)\b/)) return 'old-receipt';
  if (receipt) return has(/\b(scan\w*|photo|photos|picture|image|screenshot|pdf|camera|escan\w*|foto|imagen|captura|camara)\b/) && !lost ? 'read-receipt' : '';
  if (has(/\b(recipes?|recetas?|servings?|porciones|raciones)\b/) &&
      has(/\b(adjust\w*|resize|reduc\w*|increase|multiply|ajust\w*|adapt\w*|aument\w*|cambi\w*|multiplic\w*)\b/) &&
      has(/\b(amounts?|quantities|ingredients?|servings?|portions?|people|cantidades|porciones|raciones|personas|ingredientes)\b/)) return 'scale-recipe';
  if (has(/\b(what (?:could|can|should) (?:i|we) (?:cook|make)|dinner (?:from|with|ideas)|que (?:puedo |podemos )?(?:hacer (?:de cenar|para (?:comer|cenar)|con)|cenar|cocin\w*|prepar\w*)|ideas (?:para |de )?cenar?)\b/) &&
      !has(/\b(lists?|listas?|presupuesto|subscription|membership|suscripcion|buy|comprar)\b/)) return 'dinner-ideas';
  if (has(/\b(backup|respaldo|recipes?|recetas?|apple reminders|recordatorios de apple|coupon|cupon|barcode|upc)\b/)) return '';
  // The store check happens when the shopper finishes a trip, not at a particular date.
  if (has(/\b(remind\w*|forgot\w*|forget\w*|alert\w*|record\w*|olvid\w*|avis\w*)\b/) &&
      has(/\b(check ?out|leav\w* (?:the )?(?:shop|store)|finish (?:my |the )?trip|antes de (?:salir|irme|pagar|terminar)|caja|salir del super)\b/) &&
      !has(/\b(payments?|suscripcion|membership|expire\w*|dates?|caduc\w*|venc\w*|fecha)\b/)) return 'trip-priority';
  if (!purchase && has(/\b(remind\w*|alerts?|notif\w*|avis\w*|recordar\w*|recordatorio[s]?)\b/) &&
      has(/\b(food|expire\w*|spoils?|bad|before|use by|date|milk|fridge|comida|alimentos?|antes|caduc\w*|venc\w*|fecha|leche|refri)\b/)) return 'food-date';
  if (!list && has(/\b(groceries|compras|productos)\b/) && has(/\b(where did|where are|donde (?:estan|quedaron)|desaparecieron)\b/)) return 'find-groceries';

  // A past bill or list can be the subject or just tell us when the
  // shopper bought an item. Only the whole trip belongs in receipt history.
  const pastBasket = phrase.match(/\b(?:our )?(?:last|previous) (?:grocery bill|(?:grocery |shopping )?(?:list|trip))\b/) ||
    phrase.match(/\b(?:(?:ultima|anterior) (?:lista|compra)(?: super)?|(?:lista|compra)(?: super)? (?:pasada|anterior))\b/);
  if (!purchase && pastBasket) {
    const amount = phrase.replace(pastBasket[0], '').trim().replace(/ +/g, ' ');
    if (/^(?:(?:much )?(?:was|did (?:pay(?: on)?|spend on|cost)|spent on)|cost|(?:(?:much )?was )?total(?: on)?)$/.test(amount) ||
        /^(?:cuanto (?:costo|salio|gaste|pague|fue)|(?:cuanto|cual) fue total)$/.test(amount)) return 'old-receipt';
    if (/^much (?:was|were) .+ on$/.test(amount)) return 'last-price';
  }
  const previous = pastBasket || has(/\b(last (?:time|week)|before|previous\w*|earlier|ultima vez|vez (?:pasada|anterior)|semana pasada|antes)\b/);
  const pastGrocery = has(/\b(?:what was|how much (?:was|were)) (?:the )?(?:milk|eggs?|bread|rice|beans|cheese|chicken|beef|apples?|tortillas?)\b/);
  // The past tense can identify a price lookup without "last time".
  if (previousPayment && !receipt && !has(/\b(delivery|shipping|envio|entrega|tarifa|fees?)\b/)) return 'last-price';
  if (!purchase && previous && (pastGrocery || paid || has(/\b(pay|prices?|spent|cost|gaste|gasto|precios?|costo|costaron|cuanto valia)\b/))) return 'last-price';
  const store = has(/\b(supermarkets?|supermercados?|tiendas?|stores?|shops?|supers?)\b/);
  if (store && has(/\b(two|2|both|other|another|different|second|dos|ambas|otra|otro|segunda?|diferentes)\b/) &&
      has(/\b(prices?|compare|comparing|precios?|comparar|comparo|cheaper|barata|driv\w*|gas|fuel|savings?|detour|worth|gasolina|ahorr\w*|conviene|desvio|traslado)\b/)) return 'stores';
  const units = has(/\b(per (?:unit|pound|ounce|kg|lb|liter|oz)|por (?:kilo|litro|pieza|unidad|gramo|onza))\b/);
  if ((units || has(/\b(size|sizes|packs?|packages?|box|boxes|bags?|paquetes?|tamanos?|bolsas?|cajas?|presentacion|presentaciones)\b/)) &&
      has(/\b(buy|best|cheaper|cheapest|which|pick|choose|worth|conviene|compro|comprar|elijo|barat[ao]|mejor)\b/)) return 'pack-size';
  if (list && !purchase && !receipt && !units && !lost && !previous && has(/\b(prices?|precios?)\b/) &&
      !has(/\b(compare|comparar|reco\w*|history|historial|currency|moneda|dollars?|pesos?|unit|unidad|book|libro)\b/)) return 'list-cost';
  const nextTrip = !app && !receipt && has(/\b(next (?:grocery|shopping) trip|(?:proxima|siguiente) compra)\b/);
  const basket = list || nextTrip || has(/\b(groceries|basket|grocery bill|mandado|super|carrito)\b/);
  if (!purchase && !lost && !previous && basket &&
      (has(/\b(budget|limit|presupuesto|limite|me alcanza)\b/) || has(/\b(under|within|below|less than|menos de|hasta|no pasar de) \d/))) return 'list-cost';
  if ((basket || has(/\bdespensa\b/)) && !purchase && !lost && !previous &&
      has(/\b(costs?|estimate|estimated|how much|total|spend|cuanto|cuesta|costo|sale|salir|calcular|calculo|valdra|costara|gastare)\b/) &&
      !has(/\b(compare|comparar|per|por kilo|perdi|lost|recover|recuperar|currency|moneda|dollars|pesos)\b/)) return 'list-cost';
  return '';
}

const answers = {
  'join-household': {ids:['task-free','choose-what-to-share','assign-planners'],action:'plans'},
  'list-privacy': {ids:['send-list-copy','choose-what-to-share','shared-grocery-list'],
    labels:['A list copy keeps your pantry private','Tu despensa sigue privada al enviar una copia']},
  'trip-priority': {ids:['trip-priority','next-stop']},
  'receipt-fee': {ids:['task-receipt','review-receipt-photo'],action:'receipt',nativeId:'review-receipt-photo'},
  'old-receipt': {ids:['task-receipt','finish-receipt-draft','actual-price'],action:'receipt',fragment:'receipt-interruption',
    labels:['Find an old receipt in History','Busca un ticket anterior en el Historial']},
  'scale-recipe': {ids:['task-scaler'],action:'scale'},
  'dinner-ideas': {ids:['task-meals','what-can-i-make'],action:'dinner',nativeId:'what-can-i-make',foods:[]},
  'restore-paid': {ids:['task-household'],action:'restore'},
  'phone-list': {ids:['task-list','recover-records'],action:'listHelp',nativeId:'recover-records',phoneFirst:true},
  'read-receipt': {ids:['review-receipt-photo','task-receipt','finish-receipt-draft']},
  'food-date': {ids:['check-a-food-date','printed-package-date','alerts-shortcuts']},
  'price-options': {ids:['task-estimate','task-pricebook','task-calculator','task-free']},
  'app-cost': {ids:['task-free','task-household','assign-planners','plan-privately'],action:'plans'},
  'list-cost': {ids:['task-estimate','picked-subtotal','check-spending-cap'],action:'estimate'},
  'last-price': {ids:['task-pricebook','actual-price','grocery-price-book'],action:'priceHistory',nativeId:'actual-price'},
  'pack-size': {ids:['task-calculator','compare-pack-sizes'],action:'packs',nativeId:'compare-pack-sizes'},
  stores: {ids:['task-secondstore','compare-two-stores','task-calculator'],action:'stores',nativeId:'compare-two-stores'},
  'send-copy': {ids:['task-shared','send-list-copy','shared-grocery-list'],action:'shared'},
  'short-order': {ids:['task-pickup','record-shortages','choose-backup-dinner','track-a-refund'],action:'shortage'},
};
const listRecovery = {ids:['task-list','recover-records'],action:'listHelp',nativeId:'recover-records'};

function shoppingIntent(query, text, locale) {
  const task = shoppingQuestion(query);
  if (!task) return;
  if (['browser-list','lost-list','move-list','find-groceries'].includes(task))
    return {...listRecovery,specific:true};
  // Carry only exact, unambiguous foods into the dinner finder.
  if (task === 'dinner-ideas') return mealSearch(text,locale) || {...answers[task],specific:true};
  const answer = answers[task];
  if (!answer) return;
  return {...answer,specific:true,title:answer.labels?.[locale === 'es-MX' ? 1 : 0]};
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
  // The planner calls the published dish “Tomato eggs”. A list of foods
  // such as “eggs and tomatoes” still goes to the ingredient finder.
  {terms:/^(?:(?:how to make|how do i make|recipe for|como (?:hacer|preparar)|receta de) )?(?:tomato eggs|(?:scrambled )?eggs? with tomato(?:es)?|huevos?(?: revueltos?)? con (?:jitomates?|tomates?))(?: (?:for (?:two|2)|para (?:dos|2)))?(?: recipe)?$/,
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

// Give practical questions a destination, even when the shopper calls a task
// something different from its title. Match the whole job. A mention of a list
// must never override recovery, subscriptions or a particular ingredient.
function guideIntent(terms, locale) {
  const job = terms.replace(/^(?:how (?:do i|can i|to)|can i|como(?: puedo)?|puedo) /, '');
  const t = (en, es) => locale === 'es-MX' ? es : en;
  const shortcut = (id, action, extra = {}) => ({ids:['task-' + id],action,specific:true,...extra});
  const weekly = () => shortcut('meals','dinner',{
    ids:['task-meals','task-batch','task-list'], fragment:'weekly-menu',
    title:t('Plan dinners and check the weekly grocery list','Planea las cenas y revisa la lista semanal del súper'),
  });

  // A worked batch, a calendar, a recipe and a dinner idea are different jobs.
  if (/^meal prep (?:for (?:two|2)|para (?:dos|2))$/.test(job))
    return shortcut('batch','prep',{ids:['task-batch','task-meals','task-scaler'],fragment:'prep-two',
      title:t('Make two meals for two people · Example','Prepara dos comidas para dos personas · Ejemplo')});
  if (/^(?:meal prep(?: for the week| (?:grocery|shopping) list)?|batch cooking for the week|comida para (?:toda )?la semana|meal prep para la semana)$/.test(job))
    return shortcut('batch','prep',{ids:['task-batch','task-meals','task-list']});
  if (/^(?:recetas? (?:para aprovechar|con) (?:las )?sobras de pollo|(?:recipes? (?:with|for) )?leftover (?:shredded )?chicken)$/.test(job))
    return shortcut('batch','prep',{fragment:'pollo-deshebrado',
      title:t('Make chicken tinga for rice bowls and tostadas','Prepara tinga de pollo para servir con arroz o en tostadas')});
  if (/^(?:recipes? (?:to use up|with|for) leftovers|recetas? para aprovechar (?:las )?sobras)$/.test(job))
    return shortcut('batch','prep',{fragment:'pollo-deshebrado',
      title:t('Try two ways to serve leftover chicken','Prueba dos formas de servir el pollo que sobró')});
  if (/^(?:(?:weekly )?meal plan(?:ner|ning)?(?: with (?:a )?shopping list)? for (?:2|two)(?: adults)?|(?:grocery|shopping) list meal planner|meal planner that makes a shopping list|(?:make )?a (?:grocery|shopping) list from a meal plan)$/.test(job) ||
      /^(?:(?:hacer |organizar )?(?:un |el )?menu (?:semanal|(?:para |de )?la semana)(?: para (?:dos|2)(?: personas)?)?(?: con lista (?:de compras|del super))?|que comprar para comer toda la semana)$/.test(job)) return weekly();
  if (/^(?:meal plan(?:ning|ner)? without a subscription|planear comidas sin suscripcion)$/.test(job))
    return {...weekly(), title:t('Plan a week for free in your browser','Planea una semana gratis en el navegador')};
  if (/^(?:que hago de comer hoy facil y economico|cenas economicas para dos|easy dinners? for two)$/.test(job))
    return shortcut('recipes','sample');
  if (/^(?:what to (?:make|cook) with (?:pantry ingredients|what i have)|meal planning with pantry inventory|use what you have meal planner|(?:meal plan|plan meals) with what (?:i|you) have)$/.test(job) ||
      /^que (?:hacer de comer|cocinar|cenar) con lo que tengo(?: en (?:el refri|casa))?$/.test(job))
    return {...answers['dinner-ideas'],specific:true};
  if (/^(?:scale (?:a |my |the )?recipe for (?:more|fewer|\d+) servings|(?:calcular|convertir|ajustar) (?:las )?porciones de (?:una )?recetas?|reducir (?:una |la )?receta a la mitad)$/.test(job))
    return shortcut('scaler','scale');
  if (/^(?:make|build) (?:a |my )?(?:grocery|shopping) list from (?:a |my )?recipe$/.test(job))
    return shortcut('recipes','sample');
  if (/^(?:ordenar recetas(?: de cocina)?|guardar recetas en (?:mi|el) (?:celular|iphone))$/.test(job))
    return {ids:['task-library','import-recipe-link','save-recipe-from-photo'],specific:true};

  // Keep stock, restocking and printing a shopping list separate.
  if (/^(?:(?:print(?:able)? )?(?:a |my )?(?:pantry|kitchen|food|freezer|pantry and freezer) inventory(?: (?:list|sheet))?(?: printable| for home)?|keep track of food in (?:the )?freezer)$/.test(job) ||
      /^(?:(?:hacer )?(?:un )?inventario (?:de (?:cocina|alimentos|congelador)|del congelador)(?: en casa)?|organizar (?:mi|la) despensa)$/.test(job)) {
    const freezer = /\b(?:freezer|congelador)\b/.test(job) && !job.includes('pantry');
    return shortcut('pantry','inventory',{ids:['task-pantry','food-by-location'],nativeId:'food-by-location',
      fragment:freezer ? 'freezer-sheet' : 'worksheet',
      title:freezer ? t('Print a freezer inventory sheet','Imprime tu inventario del congelador') : undefined});
  }
  if (/^(?:pantry checklist|restock (?:my |a |the )?pantry|(?:lista de )?despensa para (?:una semana|la semana|(?:dos|2) personas))$/.test(job))
    return shortcut('restock','restock',{ids:['task-restock','restock-staples','task-list']});
  if (/^(?:(?:family|shared) (?:grocery|shopping) list(?: app)?|(?:share|send) (?:a |my )?(?:grocery|shopping) list without an app|compartir (?:una |mi |la )?lista (?:del super|de supermercado|del mandado))$/.test(job))
    return {...answers['send-copy'],specific:true};
  if (/^(?:(?:make |create |organize )?(?:a |my )?(?:grocery|shopping) list (?:on (?:my )?iphone|by aisle)|(?:hacer |crear |organizar )?(?:una |la |mi )?lista (?:del super|de compras|del mandado) en iphone)$/.test(job))
    return shortcut('shopping','offline',{ids:['task-shopping','enter-list','list-by-aisle','task-list'],fragment:'shop-route',
      title:t('Start an iPhone list and put the aisles in order','Crea una lista en el iPhone y ordena los pasillos')});
  if (/^(?:print (?:a |my )?(?:grocery|shopping) list(?: from (?:my )?iphone)?|(?:free )?printable grocery (?:shopping )?list(?: by aisle)?|(?:shopping|grocery) list for (?:two|2)(?: adults)?)$/.test(job) ||
      /^(?:(?:hacer |imprimir )(?:una |mi |la )?lista (?:de compras|del super|del mandado)|lista del mandado|lista (?:del super|de compras|de despensa) para (?:imprimir|la semana|dos personas))$/.test(job))
    return shortcut('list','print',{ids:['task-list','task-estimate','enter-list']});
  if (/^(?:what to do (?:with|about) missing groceries|what if (?:my )?groceries are missing)$/.test(job))
    return {...answers['short-order'],specific:true};
  if (/^(?:grocery )?receipt to (?:shopping|grocery) list$/.test(job))
    return shortcut('receipt','receipt',{fragment:'receipt-list',
      title:t('Use a receipt to plan the next list','Usa el ticket para planear la próxima compra')});
  if (/^(?:app para )?registrar tickets? de compra$/.test(job))
    return {...answers['read-receipt'],specific:true};

  // Future costs refer to this trip. Past receipts and a weekly budget do not.
  if (/^(?:(?:online )?(?:grocery|shopping) list with (?:prices|(?:a )?running total)|estimate (?:my )?grocery costs? before shopping|lista (?:del super|de compras|del mandado) con precios)$/.test(job))
    return {...answers['list-cost'],specific:true};
  if (/^(?:(?:keep (?:a )?)?grocery (?:store )?price book|track grocery prices (?:over time|by store))$/.test(job))
    return {...answers['last-price'],specific:true};
  if (/^(?:how much (?:should (?:i|we) spend on|to budget for) groceries for (?:two|2)(?: adults)?|cuanto gastar en (?:despensa|el super) para (?:dos|2)(?: personas)?)$/.test(job))
    return shortcut('period','weeklyBudget',{ids:['task-period','task-estimate'],fragment:'budget-for-two',
      title:t('See a weekly grocery budget for two · Example','Revisa un presupuesto semanal para dos · Ejemplo')});
  if (/^(?:keep track of grocery spending|(?:make |set )?(?:a |my )?weekly grocery budget|calculate grocery costs? per week|weekly grocery budget for two|grocery budget calculator for two)$/.test(job) ||
      /^(?:presupuesto (?:para el|del) super|gastos de comida por semana|llevar el control de gastos de comida)$/.test(job))
    return shortcut('period','weeklyBudget',{ids:['task-period','task-estimate']});
  if (/^(?:app para comparar precios del supermercado|grocery store price comparison app)$/.test(job))
    return {...answers.stores,specific:true,
      title:t('Enter two store totals to compare trips','Anota tus precios y compara dos tiendas')};
  if (/^(?:is buying in bulk cheaper|buy(?:ing)? in bulk|ahorrar en la despensa|(?:saber si me )?conviene comprar (?:por mayoreo|al mayoreo|el paquete grande))$/.test(job))
    return {...answers['pack-size'],fragment:'buy-bigger',specific:true,
      title:t('Check if the bigger pack saves you money','Revisa si ahorras con el paquete grande')};
  if (/^(?:(?:calculate |compare |work out )?(?:the )?(?:unit )?price per (?:100 ?g|lit(?:er|re))|(?:calcular |calculo |comparar )?(?:el )?precio por litro)$/.test(job))
    return {...answers['pack-size'],fragment:'measure-price',specific:true,
      title:t('Compare milk by the liter or rice by weight','Compara la leche por litro o el arroz por peso')};
  if ((locale === 'en-US' && /^(?:calculate |compare )?(?:the )?(?:unit )?price per (?:ounce|pound)$/.test(job)) ||
      (locale === 'es-MX' && /^(?:(?:calcular |calculo |comparar |sacar )?(?:el )?precio (?:de un producto )?por (?:100 ?(?:g|gramos)|gramo|kilo)(?: calculadora)?|cuanto cuesta el gramo)$/.test(job)))
    return {...answers['pack-size'],fragment:'pack-rate',specific:true,
      title:t('Work out the price per ounce or pound','Calcula el precio por gramo, por 100 g o por kilo')};
  if (/^(?:compare grocery prices per unit|(?:calculate |compare )?(?:the )?(?:unit )?price per (?:gram|pound|ounce)|(?:calcular |calculo |comparar )?(?:el )?precio por (?:100 ?(?:g|gramos)|gramo|kilo)(?: calculadora)?)$/.test(job) ||
      /^(?:comparar precios de productos|sacar el precio de un producto por kilo|cuanto cuesta el gramo)$/.test(job))
    return {...answers['pack-size'],specific:true};
}

export function searchIntent(query, locale) {
  const text = normalize(query).trim().replace(/\s+/g, ' ');
  const terms = searchTerms(text).join(' ').replace(/^room in the cart /, '');
  // Offer a published recipe by its own name, without marking its ingredients
  // as on hand or changing any personal amounts in the meal planner.
  if (locale === 'en-US' && /^(?:(?:how to make|recipe for) )?(?:skillet )?(?:black bean )?quesadillas?(?: recipe)?$/.test(terms))
    return {ids:['task-meals'], action:'dinner', specific:true, recipe:'black-bean-quesadillas', title:'Cook black bean quesadillas · Free recipe'};
  if (locale === 'es-MX' && /^(?:(?:como (?:hacer|preparar)|receta de) )?enfrijoladas?(?: con queso(?: fresco)?)?$/.test(terms))
    return {ids:['task-meals'], action:'dinner', specific:true, recipe:'enfrijoladas', title:'Prepara enfrijoladas con queso fresco · Receta gratis'};
  const rule = guideIntent(terms, locale) || shoppingIntent(query, text, locale) || intents.find(intent => intent.terms.test(terms));
  return rule || mealSearch(text, locale) || {ids: []};
}

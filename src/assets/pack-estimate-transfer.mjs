// The trip estimator prices whole shelf packages. Keep its count and price fields
// as plain decimal strings even when the result was formatted for display.
export function packEstimateChoices(result, view) {
  if (result.mode !== 'whole' || !result.A.packs) return [];
  if (result.mix) return [{ A: result.mix.countA, B: result.mix.countB }];
  return (view.winner ? [view.winner] : ['A', 'B']).map(id => ({ [id]: result[id].packs }));
}

export function packEstimateLines(counts, result, view, comparisonId, product, currency) {
  return Object.entries(counts).map(([letter, packs]) => {
    const cents = result[letter].price;
    const formattedPrice = (cents / 100n) + '.' + String(cents % 100n).padStart(2, '0');
    // The estimator accepts 24 characters, including optional trailing decimals.
    const price = formattedPrice.length > 24 ? formattedPrice.replace(/\.?0+$/, '') : formattedPrice;
    const label = view[letter].label;
    return {
      id: comparisonId + ':' + letter, comparisonId, count: String(packs), price, currency,
      name: product ? product + ' · ' + label : label,
      // Both members keep the original request even if the other is later removed.
      purchase:{product, need:String(result.need), needUnit:result.needUnit,
        size:String(result['size' + letter]), packUnit:result[letter].packUnit,
        ...(Object.keys(counts).length > 1 ? {mix:comparisonId} : {})},
      basisLabel: label, basisKey: result[letter].size + '|' + result[letter].packUnit,
    };
  });
}

// Amounts in each dinner feed two. Package prices are illustrative inputs.
export const weeks = {
  'en-US': {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    currency: 'USD',
    // ID, grocery name, unit, quantity per price, price, sale type, stock and amount reserved.
    groceries: [
      ['chicken', 'Boneless chicken thighs', 'lb', 1, 3.5, 'loose'],
      ['broccoli', 'Frozen broccoli florets', 'oz', 12, 1.6],
      ['potato', 'Russet potatoes', 'lb', 1, 1.2, 'loose'],
      ['beans', 'Black beans (15 oz can)', 'can', 1, 1],
      ['tortilla', 'Flour tortillas', 'each', 8, 2.4, 'pack', 4, 2],
      ['cheddar', 'Cheddar', 'oz', 8, 2.5],
      ['tomato', 'Diced tomatoes (14.5 oz can)', 'can', 1, 1.25],
      ['pasta', 'Dry pasta shells', 'oz', 16, 1.5],
      ['whitebeans', 'White beans (15 oz can)', 'can', 1, 1.1],
      ['rice', 'Dry long-grain rice', 'oz', 16, 1.5, 'pack', 6, 2],
      ['corn', 'Frozen corn', 'oz', 12, null],
      ['eggs', 'Eggs', 'each', 6, null],
      ['freshTomato', 'Fresh tomatoes', 'each', 1, null],
      ['spinach', 'Spinach', 'cup', 1, null, 'loose']
    ],
    meals: [
      ['sheet-pan', 'Sheet-pan chicken and broccoli', 'Cut the potatoes small so they roast alongside the chicken. Add the frozen florets near the end.', [['chicken', 0.75], ['potato', 0.75], ['broccoli', 8]]],
      ['quesadillas', 'Skillet black bean quesadillas', 'Mash the drained beans, then fold them into tortillas with cheddar and toast in a skillet.', [['beans', 1], ['tortilla', 4], ['cheddar', 3]]],
      ['bean-pasta', 'Tomato and white bean pasta', 'Simmer the tomatoes and drained beans together. Toss with cooked shells, adding a splash of pasta water.', [['pasta', 6], ['whitebeans', 1], ['tomato', 1]]],
      ['jacket-potatoes', 'Broccoli-cheddar baked potatoes', 'Split the hot potatoes and fill with steamed broccoli and grated cheddar. Return to the oven to melt the cheese.', [['potato', 1.25], ['broccoli', 6], ['cheddar', 3]]],
      ['chicken-rice', 'Chicken and tomato rice skillet', 'Brown small pieces of chicken in a skillet. Add rice, tomatoes and enough water to cook the rice, then cover and simmer.', [['chicken', 0.75], ['rice', 4], ['tomato', 1]]],
      ['rice-bowls', 'Black bean and corn bowls', 'Warm the corn with the drained beans. Serve over rice and finish with grated cheddar.', [['beans', 1], ['corn', 6], ['rice', 4], ['cheddar', 2]]],
      ['cheddar-shells', 'Broccoli and cheddar shells', 'Add broccoli to the pasta pot near the end. Reserve some pasta water to stir the cheddar into a sauce.', [['pasta', 6], ['broccoli', 6], ['cheddar', 4]]],
      ['tomato-eggs', 'Tomato eggs', 'Dice the tomato and soften it in a skillet. Pour in the beaten eggs and stir over medium heat until set. Add oregano to taste if you have it.', [['eggs', 4], ['freshTomato', 1]]],
      ['spinach-eggs', 'Spinach and egg wraps', 'Wilt the fresh spinach in a nonstick skillet. Stir in beaten eggs and cook until set. Divide among warm tortillas and roll up. Add cheese if you like.', [['eggs', 4], ['tortilla', 4], ['spinach', 1]]],
      ['egg-quesadillas', 'Scrambled egg quesadillas', 'Scramble the eggs in a nonstick skillet until set. Divide the eggs and grated cheddar among the tortillas. Fold and toast on both sides until the cheese melts.', [['eggs', 4], ['tortilla', 4], ['cheddar', 2]]]
    ]
  },
  'es-MX': {
    days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
    currency: 'MXN',
    groceries: [
      ['tortilla', 'Tortillas de maíz', 'each', 12, 18, 'pack', 8, 2],
      ['frijol', 'Frijoles cocidos y escurridos', 'g', 400, 25],
      ['queso', 'Queso fresco', 'g', 250, 42],
      ['cebolla', 'Cebolla', 'g', 1000, 28, 'loose'],
      ['calabacita', 'Calabacita', 'g', 1000, 32, 'loose'],
      ['jitomate', 'Jitomate', 'g', 1000, 30, 'loose'],
      ['jitomatePieza', 'Jitomate por pieza', 'each', 1, null],
      ['arroz', 'Arroz crudo', 'g', 500, 18, 'pack', 125, 25],
      ['pollo', 'Pechuga de pollo sin hueso', 'g', 1000, 130, 'loose'],
      ['chipotle', 'Chipotle adobado', 'g', 105, null],
      ['lenteja', 'Lentejas secas', 'g', 500, 26],
      ['zanahoria', 'Zanahoria', 'g', 1000, 18, 'loose'],
      ['huevo', 'Huevo', 'each', 6, 24],
      ['nopales', 'Nopales', 'g', 1000, null, 'loose'],
      ['espinaca', 'Espinacas', 'cup', 1, null, 'loose']
    ],
    meals: [
      ['enfrijoladas', 'Enfrijoladas con queso fresco', 'Licúa los frijoles con agua hasta que la salsa cubra una cuchara. Caliéntala, pasa las tortillas por la salsa y termina con queso y cebolla.', [['tortilla', 6], ['frijol', 300], ['queso', 60], ['cebolla', 40]]],
      ['calabacitas', 'Calabacitas guisadas con arroz', 'Sofríe la cebolla y el jitomate. Añade la calabacita en cubos y acompaña con arroz cocido.', [['calabacita', 350], ['jitomate', 150], ['cebolla', 40], ['arroz', 100]]],
      ['tinga', 'Tostadas de tinga de pollo', 'Hornea las tortillas hasta que estén crujientes. Para la tinga, guisa el pollo cocido y deshebrado con cebolla, jitomate y chipotle.', [['tortilla', 6], ['pollo', 250], ['cebolla', 80], ['jitomate', 200], ['chipotle', 10]]],
      ['lentejas', 'Lentejas con zanahoria', 'Cuece las lentejas con la zanahoria picada. Añade un sofrito de jitomate y cebolla. Sirve con tortillas calientes.', [['lenteja', 140], ['zanahoria', 140], ['jitomate', 120], ['cebolla', 40], ['tortilla', 4]]],
      ['tacos', 'Tacos de calabacita con queso fresco', 'Dora la calabacita y la cebolla en un sartén. Reparte en tortillas calientes y desmorona el queso encima.', [['tortilla', 6], ['calabacita', 300], ['cebolla', 40], ['queso', 80]]],
      ['arroz-rojo', 'Arroz rojo con huevo estrellado', 'Licúa el jitomate con la cebolla y agua. Dora el arroz y cuécelo con esa mezcla. Sirve con huevo estrellado.', [['arroz', 120], ['jitomate', 150], ['cebolla', 40], ['huevo', 4]]],
      ['sopa', 'Sopa de tortilla con frijoles', 'Tuesta las tortillas en tiras. Sirve sobre un caldillo caliente de jitomate, cebolla y chipotle con frijoles. Termina con queso fresco.', [['tortilla', 4], ['frijol', 250], ['jitomate', 180], ['cebolla', 40], ['chipotle', 5], ['queso', 40]]],
      ['nopales-huevo', 'Nopales con huevo', 'Corta los nopales limpios en tiras y cuécelos en agua hasta que estén tiernos. Escurre, saltea en un sartén y agrega los huevos batidos. Revuelve hasta que cuajen.', [['nopales', 200], ['huevo', 4]]],
      ['tomato-eggs', 'Huevos con jitomate', 'Pica el jitomate y cocínalo en un sartén hasta que se suavice. Añade los huevos batidos y revuelve a fuego medio hasta que cuajen. Si tienes orégano, agrega un poco al gusto.', [['huevo', 4], ['jitomatePieza', 1]]],
      ['spinach-eggs', 'Tacos de huevo con espinacas', 'Saltea las espinacas frescas en un sartén antiadherente hasta que se suavicen. Añade los huevos batidos y revuelve hasta que cuajen. Sirve en tortillas calientes. Si quieres, agrega queso fresco.', [['huevo', 4], ['tortilla', 4], ['espinaca', 1]]]
    ]
  }
};

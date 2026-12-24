# Maintain the tomato and egg recipe

The [English recipe](https://roominthecart.com/recipes/) and [Mexican Spanish recipe](https://roominthecart.com/es/recetas/) describe the same two-serving dish. The recipe card, numbered instructions and Recipe structured data come from [recipe_details.py](../src/recipe_details.py). The step reader uses the visible instructions, so it stays in sync with the printed copy.

## Editorial basis

Room in the Cart prepared this adaptation. The publisher is Venture House Group LLC. Mediterranean-style describes the combination of tomato, egg and oregano. The five minutes of prep and ten minutes of cooking are estimates. A [similar skillet recipe](https://www.carolinescooking.com/greek-eggs-with-tomato-strapatsada/) provides a point of comparison. The method uses a nonstick skillet with optional water. The final instruction follows [FDA advice on scrambled eggs](https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety). Readers should cook until fully set.

The estimate of 155 kcal per serving assumes two equal portions of the following ingredients.

| Ingredient | Amount in the pan | Estimated energy |
| --- | --- | ---: |
| [Large eggs, USDA 01123](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/SR/SR28/reports/sr28fg01.pdf#page=402) | Four, 200 g of edible egg at 143 kcal per 100 g | 286 kcal |
| [Medium tomato, University of Rochester](https://www.urmc.rochester.edu/encyclopedia/content?contentid=11529-6&contenttypeid=76) | One, 123 g | 22.14 kcal |
| [Dried oregano, USDA 02027](https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg02.pdf#page=101) | Half a teaspoon, about 0.5 g | 1.325 kcal |

The estimated total is 309.465 kcal. Divide by two and round to the nearest calorie. Additional oil, butter and sides are excluded. Keep the visible disclosure, the calculation and the numeric serving count together if the recipe changes.

## Assets and search

Run the following from the repository root after installing the project dependencies, Playwright Chromium and FFmpeg with H.264 support. Regenerate the movies only when updating their content.

```sh
python3 -B src/build.py
node tools/render-recipe-cards.mjs
node tools/render-cooking-guide.mjs --steps
FFMPEG=/path/to/ffmpeg node tools/render-cooking-guide.mjs
python3 -B src/build.py
python3 -B qa/seo-audit.py
npm run test:browser -- cooking-guide.spec.mjs
```

The card renderer reads the built recipe. The movie renderer draws the silent instructions with the site's pear, fonts and serving illustration. Pass `--samples` for a storyboard. Check the actions and doneness cues in both languages. The 36-second movies use native controls and wait for the reader to start playback. The four written steps cover the same actions.

The `--steps` option redraws both the 240 px and 640 px step illustrations from the same scenes without re-encoding the videos. Each `HowToStep` uses its visible name, instructions, stable fragment and corresponding full-resolution drawing. Preserve the fragments when editing the copy. Keep the video markers at the start of the corresponding actions and test the return link. The current chapters start at 5, 11, 17 and 23 seconds. Readers without JavaScript still have the written method, drawings and native player.

Each localized recipe URL in the [sitemap](https://roominthecart.com/sitemap.xml) includes its own [video entry](https://developers.google.com/search/docs/crawling-indexing/sitemaps/video-sitemaps). The title, description, thumbnail, MP4, duration and publication date match the video on that page. The SEO audit checks them against the visible recipe and structured data. The site still has 46 canonical pages. A video entry helps discovery, and Google decides separately whether to index a page or video.

Keep the first upload instant on each [VideoObject](https://developers.google.com/search/docs/appearance/structured-data/video) when redeploying unchanged movies. Use the date of a substantive edit for each sitemap entry in [build.py](../src/build.py). Avoid resetting dates on routine builds. Check [Google’s recipe requirements](https://developers.google.com/search/docs/appearance/structured-data/recipe) when adding fields.

## Reader feedback

Apply [the idempotent schema](../hosting/recipe-ratings.sql) once to the production Pages project's existing D1 binding `PACK_USAGE` before publishing the worker. Execute each complete trigger through its `END;`. Keep the final aggregate initialization. The tables are independent of the existing pack counter. Insert, change and withdrawal triggers maintain one totals row. The aggregate endpoint reads only that row.

The production recipe pages fetch `GET /_ratings/tomato-eggs` without credentials. Both languages show the same count and mean, rounded to one decimal. At zero ratings the page shows no score and the Recipe node omits `aggregateRating`. Once a reader rates the dish, the [visible score and JSON-LD](https://developers.google.com/search/docs/appearance/structured-data/generate-structured-data-with-javascript) update from the same response. Only use [ratings from readers of this recipe](https://developers.google.com/search/docs/appearance/structured-data/review-snippet). Never send test ratings to production.

A submission requires a score and confirmation that the reader made the recipe. The browser saves a random code to allow future changes or withdrawal. The worker stores the score keyed by recipe and a digest of the code. No name, IP address, raw code, pantry or shopping data is written to these tables. Clearing browser data removes the reader's edit capability and keeps the score. This model limits repeat votes from the same browser while its code persists. It cannot establish a unique identity across devices. The shared limit is 30 submissions or changes per recipe per minute. Readers can still withdraw during a busy minute.

If the initial totals are unavailable or invalid, the page offers a manual retry and keeps the editor closed. Before a submission or removal, the browser marks that action as unconfirmed alongside the edit code. It saves no score. If a response is lost, the reader can retry or withdraw with the same code in either language. Loading the public average never confirms an individual vote or repeats a write.

Use the local SQLite tests in `tests/recipe-ratings.test.mjs` to exercise writes and trigger behavior. The browser rating fixtures run offline. A public release check should read the totals, confirm that both pages display those totals, and verify that preview hosts keep the endpoint disabled.

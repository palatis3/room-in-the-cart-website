# Room in the Cart website

Room in the Cart’s marketing site serves US English at `/` and Mexican Spanish at `/es/`. Each language has a searchable iPhone feature directory, a Free plan overview, an annual Household plan comparison, and guides to food storage, saved recipes and in-store shopping. Four bilingual walkthroughs cover batch cooking, dated prices, a weekly grocery budget and shared picking. A pantry restock checklist shows how much to buy after counting reserved food and confirmed deliveries. The worksheets and calculators are free to use in a browser. Cloudflare Pages serves the static build. The canonical hostname is `roominthecart.com` and both `www.roominthecart.com` and the production Pages alias redirect to it. The default prelaunch build excludes marketing pages and assets from search on production and preview hosts.

## Follow dinner from the pantry to the store

Each language has 23 pages. The homepage introduces the iPhone app through expiration dates, barcode and receipt scanning, spoken pantry updates and in-store price comparisons. Each language has a dinner example that matches its iPhone pantry screenshot. Six eggs, four tortillas and spinach lead to a 15-minute dinner for two. The app identifies the missing cheese for quesadillas. The homepage links to the guides, browser tools and plan details.

The iPhone directory offers 119 tasks in eight topics, nine illustrated guides, nine free tools and two plan pages per language. The site navigation opens the directory introduction at `#iphone-features`. Guides opens the task index at `#fl-other-title`, even from a filtered search. Use `#fl-featured-title` to go straight to the topic index or `#web-tools` to go to the browser tools. The example switcher lets readers inspect real, localized screens without automatic rotation. A guide’s return link can restore the prior search, while an explicit chapter link opens that chapter even if an earlier search hid it. Its search matches English and Mexican Spanish terms and keeps the selected task when a reader changes language. Plans links directly to the Free and Household comparison. Readers can choose a storefront independently of the language. Help opens the localized support index directly. The browser tools remain available without signing in.

### Build 15 website refresh

The comparison starts with [app PR #165](https://github.com/palatis3/room-in-the-cart/pull/165) (build 14) and ends with [app PR #191](https://github.com/palatis3/room-in-the-cart/pull/191) (build 15). Marketing and Help are released separately from the App Store. Keep preview language until the storefront listing is public.

- Pantry, Shop, Dinners, History and Settings use localized iPhone captures. The homepage example starts with three foods. The guides cover the saved pantry count, picking part of a grocery, recording a discard reason and checking permissions.
- [Free workflows](https://github.com/palatis3/room-in-the-cart/blob/e74096a614196ec24c80a9f3c1dcfef99fd79ca4/docs/product/FREE-WORKFLOWS.md) and [Household planning](https://github.com/palatis3/room-in-the-cart/blob/e74096a614196ec24c80a9f3c1dcfef99fd79ca4/docs/HOUSEHOLD-PLANNING.md) define the ten free and nine paid workflows. The website does not offer retailer ordering.
- The task directory and the page instructions use the same entries in `src/feature_library_data.json`. Keep fragment IDs stable when editing localized titles. Change the example text or placement links in `src/iphone_guides.py`. Browser worksheets remain independent of iPhone data.
- Household Annual is USD 24.99 in the U.S. for up to two named adult planners. New purchases are unavailable in Mexico. Subscription eligibility, an invitation to join a household, a planning seat and permission to see a shared budget are separate.
- `qa/screen-review.json` records the native source, source and output checksums, crop bounds and export dimensions. Use `qa/help-captures.json` for the separate Help project. The public export contains fictional examples only.

## Build and preview

Use Python 3.12 and Node.js 24. All page source, optimized photographs, localized app screenshots and fonts needed for the build are checked in.

```sh
python3 -B src/build.py
python3 -m http.server --directory dist 8050
```

Open [the local preview](http://localhost:8050/). The generated site is in `dist/`.

## Edit

- Edit the feature directory in `src/feature_library.py` and `src/feature_library_data.json`. The directory inventory regression covers existing iPhone tasks, bookmarks and guide destinations. Individual guides and tool introductions use the shared Kitchen Stories components in `src/kitchen_stories.py`.
- Edit the localized homepage headline, app capabilities, pantry example and plan summaries in `src/product_home.py`. The homepage uses `src/assets/homepage.css`. The shared masthead and guide examples use `src/assets/product-overview.css`. The four browser examples and iPhone previews in `src/home_gallery.py` have direct links if the gallery script fails.
- The canonical route pairs are in `src/routes.py`. The five guides, printable worksheets and localized article metadata are in `src/field_guides.py`. The shared layout, Contact pages, public metadata and sitemap are generated by `src/build.py`.
- See [the bilingual recipe guide](docs/recipe-guide.md) for the calorie estimate, cooking videos, recipe card exports, search data and optional reader ratings. The ratings schema shares the production D1 binding with the pack counter and uses separate tables.
- Edit the calculator renderer in `src/pack-calculator.mjs` and its browser logic in `src/assets/pack-calculator.mjs`. Unit prices compare compatible quantities. Whole packs use the amount needed and the number of packs required. USD and MXN are independent user-entered prices.
- The free second-store calculator lives in `src/second_store.py`. Its browser logic and styles are in `src/assets/second-store.mjs` and `src/assets/second-store.css`.
- The weekly meal planner lives in `src/weekly_menu.py`; the single-trip budget tool lives in `src/trip_estimator.py`. Their browser assets are under `src/assets/`.
- Regenerate the two homepage link previews from the localized homepage copy, localized dish photograph, pear and bundled Figtree font with `node tools/render-home-cards.mjs`. The current screenshots and their source hashes are recorded in `qa/screen-review.json`.
- Shared type and colors live in `src/assets/site.css`. Figtree is the primary variable face for headings, controls and body copy. Barlow Condensed is reserved for selected compact figures. Both faces and the earlier social card typefaces are self-hosted under `src/media/fonts/` with their OFL licenses.
- When Apple confirms availability, check the actual US and MX listings for app ID 6837367554. Add the official localized badges to `src/media/` and link each one to its verified listing in `src/product_home.py` with the appropriate localized availability text. Check the appropriate storefront link on a phone. Publishing a download link and opening the site to search are separate decisions.

## Blender illustrations

The thirteen transparent WebP layers in `src/media/kitchen/` are original offline renders. No 3D runtime, sound, video player, tracking, or remote image requests are needed.

- On the restock checklist, each jar corresponds to one usable row. Held or undelivered packs cannot fill it. Invalid counts hide that summary.
- The comparison basket shows coins when the net outcome including any selected time cost is positive and the optional time window is met. An incomplete comparison, a tie or a loss shows the plain basket.
- The pear is part of the existing footer return link. Motion runs once per interaction where the browser allows it. Text, accessible names and calculations work independently of the pictures.

Use `node --test tests/kitchen-assets.test.mjs` to verify the 100,000-byte art budget. Run `npm run test:browser -- strict-kitchen-motion performance.spec` after a prelaunch build to check both languages, the mobile homepage image budget, motion preferences and the calculator states.

## Verify

GitHub Actions checks pull requests to `main` and pushes to `main` using the pinned Playwright container. Update the container tag and digest with the Playwright package so its bundled browsers match the tests. To run the complete suite before pushing, use the following commands from the repository root.

```sh
npm ci
npx playwright install --with-deps --only-shell chromium webkit
npm run verify
```

The checks cover all 46 canonical routes, reciprocal language links, metadata, index controls, edge redirects, grocery calculations and mobile layout with enlarged text. The full Chromium suite is supplemented by a tablet layout check and an iPhone-sized WebKit touch check. The browser suite starts its own server on loopback port 8051. To use a compatible Chromium installation, set the optional `CHROMIUM_BINARY` environment variable to its executable path.

The bilingual link audit also walks the main content with menus, search results and disclosures closed. It checks that each page has links from at least two other pages. Keep every marketing destination within two content links of its localized homepage. Help and Privacy can take one more step. These are project goals for shoppers.

For a change to one shopper journey, build the current prelaunch site and exercise that journey before pushing. This command exercises the sticky header in English and Spanish.

```sh
npm run check:journey -- strict-free-tools-header
```

The argument selects Playwright spec files across their configured browsers and languages. You can supply several file names together. With no filter, the command runs the entire browser suite. Batch the fixes that pass locally into a single push. The required PR and independent merged-main checks still run every test.

The four CI groups use observed seconds per case for each browser and spec file. The weights use five successful Actions runs (51478511640, 51481355961, 51483818618, 51484647880 and 51489228013). Across those runs, the first group took a median of 130 extra seconds to start its browser tests while it checked the prelaunch and public packages. The splitter accounts for that time per worker before distributing the browser cases. New files fall back to the browser average. To refresh the weights, download a few recent successful full workflow log ZIPs with `gh api repos/palatis3/room-in-the-cart-website/actions/runs/RUN_ID/logs > RUN_ID.zip` outside the checkout, then run `python3 tools/refresh-browser-timings.py /path/to/logs/*.zip`. Run `node --test tests/browser-shards.test.mjs` to verify that all discovered cases still run exactly once.

## Publish the marketing site

After the PR and independent checks on main pass, build from that clean commit. Review both languages. Keep the indexing mode consistent across the build, package and deployment checks. The default mode creates a noindex preview.

For the search-enabled production site use the existing local IndexNow proof file. A first-time setup can create one with 32 random lowercase hexadecimal characters outside the checkout. Keep that file for future releases. The package serves the proof as plain text at its matching root path. Keep its value out of the repository, page links and sitemap.

```sh
proof="$HOME/.config/roominthecart-site/indexnow.txt"
python3 -B src/build.py --indexing public
python3 -B qa/seo-audit.py --indexing public
python3 -B hosting/package.py release-public --indexing public --indexnow-key-file "$proof"
node qa/public-release.mjs --name=release-public --indexnow-key-file="$proof"
```

Upload `hosting/release-public.zip` to the production environment in the existing Cloudflare Pages project `room-in-the-cart-public`. Keep the previous deployment available for rollback. The help and privacy documents at `help.roominthecart.com` have their own release process.

```sh
python3 -B tools/verify_site.py --indexing public --manifest hosting/release-public-manifest.json --output live-check.json
```

Confirm that the deployed canonical pages, translations, media, redirects, robots directives, real errors and response hashes pass. Check the deployed root proof against the local file before notifying search engines. Keep the verified ownership DNS records. Submit `https://roominthecart.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools on the first public launch. Send only new, changed or removed canonical URLs to [IndexNow](https://www.indexnow.org/documentation). Future releases can retain the same sitemap URL.

## Update Privacy or Support for installed iPhones

1. Edit both languages in [the privacy policy](help-site/public/privacy/index.html) or [the support page](help-site/public/support/index.html). Keep the language anchors and update the published policy date when its substance changes. The site and the app link to these documents.
2. Review the rendered English and Spanish pages. Follow the [help deployment instructions](help-site/README.md) to publish to the existing Vercel help project. Pushing to Git or uploading the marketing ZIP alone does not publish a policy change.
3. From the repository root run `node help-site/verify.mjs --live`. It checks the bytes from the signed 1.0 app’s Vercel address, the branded help domain used in the App Store draft, and the English and Spanish marketing shortcuts against the versioned documents. Open Privacy from the app in each language to check the reader’s experience. The currently installed binary can read a published wording change the next time the reader opens that online document.
4. When the app’s data practices change, review the app’s offline explanations, actual behavior and App Store privacy responses alongside the policy. Offline text ships in the app binary. Apple maintains the store responses separately. [Manage app privacy](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/)

## URLs and indexing

Prelaunch is the default for every normal build and package. Marketing pages and assets return `X-Robots-Tag: noindex, follow`. Each HTML document also includes a robots meta tag. The sitemap lists all canonical pages for verification. Robots.txt permits fetching their directives and omits the sitemap announcement. [Google’s noindex guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

English and Spanish each have direct task URLs. The earlier 12 guide URLs redirect permanently to the corresponding new page in one hop. The worker preserves the query string, and an existing fragment is inherited by the browser. Maintain the mappings in `hosting/_worker.js` and the test inventory in `tests/guide-routes.json` when URLs change. The help shortcuts keep their existing localized destinations on the Vercel help site.

### Static delivery and link recovery

Upload all four configuration files in the ZIP together. Both modes serve the current fingerprinted assets through Pages with immutable caching. Keep the 64×64 [search icon](https://developers.google.com/search/docs/appearance/favicon-in-search) at the stable path `/assets/favicon.png`. Pages revalidates this file when the design changes. HTML, old asset URLs and aggregate counts normally use the worker. The public archive overrides the default noindex header only for the exact HTTPS production pages, the current fingerprinted assets, the search icon, robots.txt and the sitemap. Keep that rule after the default to prevent conflicting directives.

If Pages falls back to static delivery, `_redirects` maps both forms of every former guide URL. Help and Privacy aliases use an internal rewrite to Contact. That page opens the matching document with only a recognized language preference and no referrer. With scripts off, use its direct Help and Privacy links. The usual worker response is still a single redirect. The live verifier continues to require that response.

### Asset caching

HTML, robots.txt, the sitemap and the original `/assets/` URLs revalidate on each use. The build gives browser resources a versioned path derived from the complete asset inventory, its transformation code and the indexing mode. Shared CSS, JavaScript imports, fonts, social images and responsive image candidates use the same version. Successful versioned assets can stay in a browser cache for one year. A resource first requested from a retired version redirects temporarily to its current stable path when that file still exists. The redirect and missing resources send `Cache-Control: no-store`.

### Testing both release modes

`npm run verify:indexing` builds an isolated public candidate in `dist-public/` and exercises its worker offline with a disposable IndexNow proof. Keep `hosting/ci-public.zip` for tests only. The default local commands build a prelaunch archive in `dist/`. Verify either archive with the matching mode and manifest.

Public releases announce the sitemap on the HTTPS apex. Preview hosts keep their noindex response header and do not advertise the sitemap. Redirects and missing pages are excluded. If a public release needs to be withdrawn, restore the last verified prelaunch archive and recheck its noindex directives.

### HTTP edge redirects

The worker combines host, scheme and page normalization in one response when the request reaches it. The live custom domains currently use DNS-only CNAMEs to Pages. Their upstream HTTP listener upgrades the scheme before Pages runs the worker, which leaves a second hop for some HTTP links. The zone also contains an enabled temporary apex-to-www parking rule. Proxying that record without first resolving the parking rule could introduce a loop. HTTPS canonical redirects and localized help shortcuts already run in the worker. [Cloudflare proxy behavior](https://developers.cloudflare.com/dns/proxy-status/)

`python3 hosting/http_redirects.py > /tmp/ritc-http-redirects.csv` exports a candidate list of exact HTTP marketing URLs for both hosts. Its 334 entries preserve the query string and use permanent redirects to the final HTTPS apex paths. An offline test compares every row with the worker. The list is separate from the Pages ZIP. Applying a zone-level rule requires proxied traffic and a separately reviewed proxy migration. The live verifier records representative HTTP first hops and can enforce them with `--require-http-single-hop` after such a migration. [Cloudflare Bulk Redirect setup](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/create-dashboard/)

## Review pack calculator use

The marketing owner reviews the two interface languages weekly. The first review is December 10, 2026 for the first complete UTC days after activation. Compare the share of eligible pack pages that submitted a valid comparison. A ready load is an interactive calculator opened with the production counter enabled. The first successful, explicit Compare action on that document adds one completion. Editing, preset buttons, automatic results and repeated submissions add none. A reload starts another document. These are counts of pages and actions. An overnight session can start and finish on different UTC days.

The calculator sends an empty same-origin request with no referrer or credentials. It honors Global Privacy Control and Do Not Track and skips WebDriver. The counter stores UTC date, language and two integer totals. Prices, quantities and grocery entries stay in the browser. A counter outage leaves the calculator usable. Browsers that withhold navigation timing or block the requests are outside the measured sample. Use a DNT header on production performance tests and local browser fixtures for synthetic completions.

To enable counting, initialize a dedicated D1 database with [the aggregate schema](hosting/pack-counts.sql), bind it as `PACK_USAGE` to the production marketing Pages environment, and deploy. The worker advertises the capability only on successful production pack HTML responses with a binding. A normal GET has a `pack-counts` Server-Timing metric. Reloading with `DNT: 1` omits it. The calculator shows the localized count disclosure only when the client enables measurement. Remove the binding and redeploy to disable counting.

Run this read-only query in the dedicated database's D1 console for the previous seven complete UTC days. Save the reporting dates, raw counts and a single follow-up decision in the publisher's private review record. Use a longer combined window when a locale has few observations. The operational Pages request count includes static assets and automated traffic, and should stay separate.

```sql
SELECT locale, SUM(ready) AS ready, SUM(completed) AS completed,
       ROUND(100.0 * SUM(completed) / NULLIF(SUM(ready), 0), 1) AS percent
FROM pack_counts
WHERE day >= date('now', '-7 days') AND day < date('now')
GROUP BY locale
ORDER BY locale;
```

A missing row means that the counter recorded no eligible requests for that locale in the window. Confirm deployment, the response metric and database availability before interpreting it. [Cloudflare Pages D1 bindings](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) · [D1 limits and pricing](https://developers.cloudflare.com/d1/platform/pricing/)

# Privacy and Support

Edit the bilingual pages in `public/privacy/index.html` and `public/support/index.html`. The installed iPhone app opens the existing Vercel hostname. App Store Connect and the website use the branded hostname. Both serve the same files. The language switch supports `?lang=en`, `?lang=es`, and the existing article anchors. The masthead links to the website in the active language. Each footer also links to the localized contact page. Support search runs in the browser and keeps the current search when the reader switches languages. Purchase restoration and renewal have dedicated links such as `/support?lang=es#restore-es` and `/support?lang=en#renewal-en`. The original Privacy policy dates to November 22, 2026. When its substance changes, update the date in both articles, including the machine-readable value and the localized display text.

## Local checks

From the repository root, install the dependencies and Playwright Chromium and WebKit as described in the main README. The check exercises English and Spanish on both engines, including touch and keyboard navigation, larger text, narrow screens, and document links with JavaScript disabled. Set `CHROMIUM_BINARY` if you use a locally installed Chromium.

```sh
node help-site/verify.mjs
```

To preview both pages, run `python3 -m http.server 8052 --bind 127.0.0.1 --directory help-site/public` and open `http://127.0.0.1:8052/privacy/?lang=es` or `http://127.0.0.1:8052/support/`.

## Publish an approved revision

The existing Vercel project is `room-in-the-cart-help`, owned by the Room in the Cart team under its historical slug `doorframe-staging`. The deployment target is production. Run these commands from the private website repository root after reviewing the Help changes and checking both localized website destinations.

```sh
(
  set -eu
  release_dir="$(mktemp -d)"
  trap 'rm -rf "$release_dir"' EXIT
  python3 help-site/build.py "$release_dir/.vercel/output"
  cd "$release_dir"
  vercel project inspect room-in-the-cart-help --scope doorframe-staging --non-interactive
  vercel deploy --prebuilt --prod --project room-in-the-cart-help --scope doorframe-staging --non-interactive --dry --json
  vercel deploy --prebuilt --prod --project room-in-the-cart-help --scope doorframe-staging --non-interactive
)
node help-site/verify.mjs --live
```

The packager copies the route configuration, both bilingual documents, the fallback page, the header stylesheet, the app icons and the Figtree and Bitter typefaces with their licenses into the isolated build directory. Production accepts the two routes with or without a trailing slash and gives each policy response a browser revalidation requirement. Both help hostnames carry a `noindex` header. The live check compares both with the reviewed source, checks all six marketing shortcuts for their exact redirect and indexing headers, opens the localized website links and checks the temporary redirect from the root to Support and confirms that Terms and unknown routes return the bilingual recovery document with HTTP 404.

[Branded Privacy](https://help.roominthecart.com/privacy) · [Branded Support](https://help.roominthecart.com/support) · [Installed-app Privacy](https://room-in-the-cart-help.vercel.app/privacy) · [Installed-app Support](https://room-in-the-cart-help.vercel.app/support)

The Help and Privacy mastheads keep the website’s localized grocery list, features, guides, free tools and plans within reach on both support hostnames. The compact menu also works without JavaScript. The cross-host regression in `qa/strict-help-navigation.spec.mjs` starts on the website, opens Help, jumps to a purchase answer, and uses the sticky navigation to return to Plans.

The header comparison in `qa/strict-help-shell.spec.mjs` uses the built website as the reference for both locales, including the sticky navigation, menu and return link. The shopper regressions in `help-site/verify-answers.mjs` exercise ordinary search phrases, the first matching answer, its instructions and its localized destination.

## Checking the answer guide

Support has twenty-five answers per language. Keep the IDs in both articles in sync with the links from the app, Contact and Plans. The question search includes English and Spanish terms on the same device. Five answers in each language have a small screenshot and a larger version loaded on request. Keep both versions in `public/examples/` and document the original simulator crop, dimensions and checksums in `qa/help-captures.json`. Only the named files go into the Help release.

The floating pear uses the same small WebP as the main site. If you change `placeReturnPear` in `src/assets/site.js`, run `node tools/sync-return-pear.mjs` to refresh its embedded copy and script hash here. Test the small-screen controls on both hosts with `npm run check:journey -- strict-floating-pear`.

After a change to inline CSS or JavaScript, update the corresponding CSP hashes. Run the host tests above and `npm run test:browser -- strict-help` against a fresh prelaunch website build. The browser tests cover language switching, the Back button with a screenshot open, answer visibility at large type sizes and the fallback if a shopper cannot copy the support address. Run `node --test tests/help-assets.test.mjs` to check artwork and capture integrity.

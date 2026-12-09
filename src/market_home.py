"""The illustrated pantry, dinner and list example on both homepages."""
from routes import local, route


def market_home(locale):
    def t(en, es):
        return local(locale, en, es)

    def srcset(ext):
        return ", ".join(f"/assets/kitchen-print-{w}.{ext} {w}w" for w in (400, 640, 960))

    sizes = "(max-width: 740px) min(91vw, 480px), (min-width: 1240px) 580px, 46vw"
    return f'''
    <section class="market-lead hp-wrap" aria-labelledby="hp-headline">
      <div class="market-copy">
        <h1 id="hp-headline">{t("What can I make <em>with what I have?</em>", "¿Qué cocino <em>con lo que tengo?</em>")}</h1>
        <p>{t("Find dinner ideas on your iPhone with the food you already have. Add only what you need to your list.", "Encuentra ideas para cenar con lo que ya tienes en casa. Agrega a tu lista del súper solo lo que te falta desde tu iPhone.")}</p>
        <a class="market-primary" href="#dinner">{t("See dinner ideas", "Ver ideas para cenar")} <span aria-hidden="true">↓</span></a>
      </div>
      <div class="market-illustration"><picture>
        <source type="image/avif" srcset="{srcset('avif')}" sizes="{sizes}">
        <img src="/assets/kitchen-print-640.webp" srcset="{srcset('webp')}" sizes="{sizes}"
        width="1536" height="1024" fetchpriority="high" alt="{t("A cook tips peas and corn into a skillet of ground beef.", "Una cocinera agrega chícharos y elote a una sartén con carne molida.")}"></picture></div>
    </section>
    <section class="market-flow hp-wrap" aria-labelledby="market-flow-title">
      <h2 id="market-flow-title">{t("Tonight, from your pantry", "Hoy, con lo que ya tienes")}</h2>
      <ol>
        <li id="pantry">
          <div class="market-step"><p class="market-kind">{t("Pantry", "Despensa")}</p>
          <h3>{t("Ground beef, peas &amp; corn", "Carne molida, chícharos y elote")}</h3>
          <p class="market-status"><span aria-hidden="true">✓</span> {t("On hand", "Ya los tienes")}</p></div>
          <span class="market-spot pantry-spot" aria-hidden="true"></span>
        </li>
        <li id="dinner" tabindex="-1">
          <div class="market-step"><p class="market-kind">{t("Dinner idea", "Idea para cenar")}</p>
          <h3>{t("One-pan beef &amp; vegetables", "Carne molida con verduras")}</h3>
          <p>{t("Cook everything together in one skillet.", "Cocina todo junto en una sartén.")}</p>
          <a href="{route("meals",locale)}#ingredient-dinners">{t("Try other ingredients", "Probar con otros ingredientes")}</a></div>
          <span class="market-spot dinner-spot" aria-hidden="true"></span>
        </li>
        <li id="list">
          <div class="market-step"><p class="market-kind">{t("Shopping list · Optional", "Lista del súper · Opcional")}</p>
          <h3>{t("Tacos tomorrow?", "¿Mañana se te antojan tacos?")}</h3>
          <p>{t("Add two tortillas to your browser list for another meal.", "Agrega dos tortillas a tu lista en este navegador para otra comida.")}</p>
          <a data-market-list href="{route("list",locale)}?tortillas=2#worksheet">{t("Add 2 tortillas to my list", "Agregar 2 tortillas a mi lista")} <span aria-hidden="true">→</span></a></div>
          <span class="market-spot list-spot" aria-hidden="true"></span>
        </li>
      </ol>
    </section>'''

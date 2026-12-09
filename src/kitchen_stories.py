"""Editorial openings for the bilingual iPhone guides and browser tools."""
from html import escape

from routes import label, local, route


GUIDES = {"food", "shopping", "library", "batch", "pricebook", "period", "shared", "pickup", "receipt"}
TOOLS = {"pantry", "meals", "list", "recipes", "calculator", "estimate", "secondstore", "restock", "scaler"}
PAGES = GUIDES | TOOLS


def evidence(locale, crop, full, size, alt, caption):
    """A legible app detail with the original-language capture one tap away."""
    base = f"/assets/screens/{locale}/"
    width, height = size
    enlarge = local(locale, "Enlarge iPhone screen", "Ampliar la pantalla del iPhone")
    return f'''<figure class="ks-evidence"><a data-zoom href="{base}{full}" data-zoom-alt="{escape(alt)}">
<img src="{base}{crop}" width="{width}" height="{height}" alt="{escape(alt)}" decoding="async">
<span>{enlarge} <span aria-hidden="true">↗</span></span></a><figcaption>{escape(caption)}</figcaption></figure>'''


def intro(locale, key, question, lead, actions, figure, *, access="free", fragment=""):
    plan = {
        "free": ("Free at launch · U.S. and Mexico", "Gratis al lanzamiento · México y EE. UU."),
        "household": ("Household Annual planned for the U.S. App Store", "Hogar anual previsto para la App Store de EE. UU."),
        "shared": ("Free at launch · Live trips require eligibility", "Gratis al lanzamiento · Compras en vivo sujetas a requisitos"),
    }[access]
    subscription = "household" if access == "household" else "free"
    plan_label = local(locale, *plan)
    section_id = f' id="{fragment}"' if fragment else ""
    heading_id = f' id="{fragment}-title"' if fragment else ""
    return f'''<header class="ks-hero"{section_id}><div class="ks-copy fg-hero-copy">
<p class="ks-kicker">{escape(label(key, locale))} <span aria-hidden="true">/</span> iPhone</p>
<h1{heading_id}>{escape(question)}</h1><p class="ks-lead">{lead}</p>
<div class="ks-actions">{actions}</div>
<p class="ks-access"><a href="{route(subscription, locale)}">{plan_label}</a></p></div>{figure}</header>'''


def tool_intro(locale, heading, lead, actions="", *, css_class="", heading_id="", visual=""):
    title_id = f' id="{heading_id}"' if heading_id else ""
    return f'''<header class="ks-workspace-intro {css_class}"><div class="ks-copy fg-hero-copy">
<p class="ks-kicker">{local(locale, "Free browser tool", "Herramienta gratis en el navegador")}</p>
<h1{title_id}>{escape(heading)}</h1><p class="ks-lead">{escape(lead)}</p>{actions}</div>{visual}</header>'''


def pack_intro(locale):
    def t(en, es):
        return local(locale, en, es)

    actions = f'''<nav class="ks-actions" aria-label="{t("Pack comparison", "Comparación de paquetes")}">
<a class="button" href="#pack-priceA">{t("Compare my two packs", "Comparar mis dos paquetes")} <span aria-hidden="true">↓</span></a>
<a href="#egg-cartons">{t("See the six-egg example", "Ver el ejemplo de los seis huevos")}</a></nav>'''
    # The result link exposes the full authentic screen; only desktop loads the illustration.
    width, height = (1150, 357) if locale == "es-MX" else (1150, 300)
    art = f'''<div class="ks-pack-art"><picture><source media="(min-width: 768px)" srcset="/assets/stories/egg-carton.jpg">
<img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" width="800" height="533" alt=""></picture>
<a class="ks-pack-sticker" href="#egg-cartons"><span>{t("iPhone preview", "Avance para iPhone")}</span>
<img src="/assets/screens/{locale}/egg-pack-result.png" width="{width}" height="{height}" alt="{t("Six eggs cost less at checkout in this example.", "En este ejemplo, el cartón de seis cuesta menos en caja.")}"></a></div>'''
    return tool_intro(locale,
        t("Which pack costs less?", "¿Qué paquete te sale más barato?"),
        t("Enter the shelf prices and pack sizes. Compare the price per unit and what it costs to bring home enough for this shop.",
          "Anota los precios del estante y el contenido de cada paquete. Compara el precio por unidad y cuánto pagarás por llevar lo que necesitas."),
        actions, css_class="tool-intro ks-pack-intro", visual=art)


def pack_example(locale):
    def t(en, es):
        return local(locale, en, es)

    rows = [
        (t("Start with what you need", "Anota cuántos necesitas"),
         t("Six eggs cover this shop. You only need one carton of either size.", "Necesitas seis huevos para esta compra. Con cualquiera de los dos cartones te alcanza.")),
        (t("Read the shelf prices", "Revisa los precios del estante"),
         t("Six eggs cost USD 2.40, or 40¢ each. A dozen costs USD 3.60, or 30¢ each.",
           "Seis huevos cuestan MXN 32, unos MXN 5.33 por huevo. La docena cuesta MXN 48, a MXN 4 por huevo.")),
        (t("Compare what you’ll pay today", "Compara lo que pagarás hoy"),
         t("The dozen saves 10¢ per egg. The six-pack costs USD 1.20 less at checkout. If you buy the dozen, you’ll have six eggs for another meal.",
           "En la docena, cada huevo sale aproximadamente MXN 1.33 más barato. Con el cartón de seis pagas MXN 16 menos hoy. Si llevas la docena, te quedan seis huevos para otra comida.")),
    ]
    steps = "".join(f"<li><h3>{title}</h3><p>{body}</p></li>" for title, body in rows)
    img = evidence(locale, "egg-pack-result.png", "03-pack-comparison.webp", (1150, t(300, 357)),
        t("Pack A costs less for six eggs. One six-pack covers the amount needed.", "El paquete A cuesta menos para llevar seis huevos. Con un cartón de seis alcanza."),
        t("The iPhone comparison shows the whole packs needed for this shop. Example prices in USD.",
          "La comparación en el iPhone muestra los paquetes enteros que necesitas para esta compra. Precios de ejemplo en MXN."))
    return f'''<section class="ks-pack-story" id="egg-cartons" aria-labelledby="egg-cartons-title">
<div><p class="ks-kicker">{t("Shopping guide", "Guía de compras")}</p>
<h2 id="egg-cartons-title">{t("Compare two egg cartons", "Compara dos cartones de huevo")}</h2>
<ol class="ks-steps">{steps}</ol><a class="text-link" href="#pack-priceA">{t("Compare my own packs", "Comparar mis paquetes")} <span aria-hidden="true">↑</span></a></div>{img}</section>'''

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


def household_launch(locale):
    text = local(locale, "Household is planned for the U.S. only.", "El plan Hogar está previsto solo para EE. UU.")
    return f'<a href="{route("household", locale)}">{text}</a>'


def intro(locale, key, question, lead, actions, figure, *, access="free", fragment=""):
    access_note = ""
    if access == "shared":
        plan = local(locale,
            "Free at launch in the U.S. and Mexico. Live lists need an eligible U.S. household, internet and permission for the trip. No launch date yet.",
            "Gratis al salir en México y EE. UU. En México aún no se pueden contratar planes Hogar. La lista en vivo requiere un hogar de EE. UU. con acceso, internet y permiso para esa compra. Aún no hay fecha.")
        availability = local(locale, "Check launch plans", "Consultar el lanzamiento")
        access_note = f'<p class="ks-access sl-availability">{plan} <a href="{route("free",locale)}#iphone-availability">{availability}</a></p>'
    elif access == "free":
        plan = local(locale, "Free · U.S. and Mexico", "Gratis en México y EE. UU.")
        launch = local(locale, "at iPhone launch", "cuando salga la app")
        access_note = f'<p class="ks-access"><a href="{route("free",locale)}#iphone-availability"><span class="se-plan">{plan}</span> · {launch}</a></p>'
    section_id = f' id="{fragment}"' if fragment else ""
    heading_id = f' id="{fragment}-title"' if fragment else ""
    return f'''<header class="ks-hero"{section_id}><div class="ks-copy fg-hero-copy">
<p class="ks-kicker">{escape(label(key, locale))} <span aria-hidden="true">/</span> iPhone</p>
<h1{heading_id}>{escape(question)}</h1><p class="ks-lead">{lead}</p>
<div class="ks-actions">{actions}</div>
{access_note}</div>{figure}</header>'''


def tool_intro(locale, heading, lead, actions="", *, css_class="", heading_id="", visual=""):
    title_id = f' id="{heading_id}"' if heading_id else ""
    return f'''<header class="ks-workspace-intro {css_class}"><div class="ks-copy fg-hero-copy">
<p class="ks-kicker">{local(locale, "Free browser tool", "Herramienta gratis en el navegador")}</p>
<h1{title_id}>{escape(heading)}</h1><p class="ks-lead">{escape(lead)}</p>{actions}</div>{visual}</header>'''


def pack_intro(locale):
    def t(en, es):
        return local(locale, en, es)

    actions = f'''<nav class="ks-actions" aria-label="{t("Pack comparison", "Comparación de paquetes")}">
<a class="button" data-resume-comparison hidden href="#pack-heading">{t("Continue my comparison", "Continuar mi comparación")}</a>
<a class="button" href="#pack-priceA">{t("Enter prices", "Anotar precios")}</a>
<a href="#egg-cartons">{t("Egg carton example", "Ejemplo con huevos")}</a></nav>'''
    # The result link exposes the full authentic screen; only desktop loads the illustration.
    width, height = (1150, 357) if locale == "es-MX" else (1150, 300)
    art = f'''<div class="ks-pack-art"><a class="ks-pack-sticker" href="#egg-cartons"><span>{t("iPhone preview", "Avance para iPhone")}</span>
<img loading="lazy" src="/assets/screens/{locale}/egg-pack-result.png" width="{width}" height="{height}" alt="{t("Six eggs cost less at checkout in this example.", "En este ejemplo, el cartón de seis cuesta menos en caja.")}"></a></div>'''
    return tool_intro(locale,
        t("Which pack costs less?", "¿Qué paquete conviene?"),
        t("Compare what you’ll pay at checkout and the price per unit.", "Compara el total en caja y el precio por unidad."),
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
           "En la docena, cada huevo sale unos MXN 1.33 más barato. Con el cartón de seis pagas MXN 16 menos hoy. Si llevas la docena, te quedan seis huevos para otra comida.")),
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

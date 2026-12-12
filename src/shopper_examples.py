"""Storefront-aware examples illustrated with real, localized iPhone screens."""
from html import escape

from routes import local, route


# The asset stem is also the section's stable link fragment.
EXAMPLES = {
    "trip-priority": (
        "shopping",
        ("Don’t leave without the milk", "Que no se te olvide la leche"),
        ("Mark milk as the main reason for your trip. Tap Done with milk still on the list and the app gives you a chance to go back for it.", "Marca la leche como el motivo principal de tu compra. Si intentas terminar sin marcarla, la app te avisa y puedes regresar por ella."),
        ("The iPhone asks whether to keep shopping for the unchecked milk.", "El iPhone avisa que la leche sigue en la lista y permite seguir comprando."),
    ),
    "spinach-history": (
        "food",
        ("Did we throw out spinach last time, too?", "¿La última vez también tiramos espinacas?"),
        ("When spinach goes bad, record how much you threw away. You can add a reason. Next time you shop, open its discard history to decide whether a smaller bag would do.", "Si se echan a perder las espinacas, anota cuánto tiraste. Si quieres, apunta el motivo. Antes de comprar más, revisa el historial para decidir si te conviene una bolsa más chica."),
        ("The spinach discard history shows the recorded date and amount.", "El historial de las espinacas muestra la fecha y la cantidad que se desechó."),
    ),
    "smaller-dinner": (
        "meals",
        ("We liked dinner. We just made too much.", "Nos gustó la cena, pero sobró demasiado."),
        ("After a planned dinner, mark “Too many leftovers” in your private meal feedback. When that dinner is on the plan again, you can review a smaller serving count. You decide whether to change it.", "Después de una cena planeada, indica en tus comentarios privados que sobró demasiada comida. Si vuelves a planear esa cena, la app puede sugerirte que prepares menos porciones. Tú decides."),
        ("Private dinner feedback on iPhone, with the leftover option selected.", "Comentarios privados sobre la cena en el iPhone, con la opción de que sobró comida marcada."),
    ),
    "pantry-while-typing": (
        "shopping",
        ("Check the fridge while you make your list", "Revisa el refri mientras haces la lista"),
        ("Start typing spinach. If the app finds a matching batch, you can check where it is, how much is available and how much is set aside. You can still put spinach on the list.", "Empieza a escribir «espinacas». Si la app encuentra un lote que coincide, puedes ver dónde está, cuánto queda disponible y cuánto apartaste. Tú decides si agregas espinacas a la lista."),
        ("The grocery entry shows the matching spinach in the fridge and the amount available.", "Al escribir espinacas, la app muestra el lote del refrigerador y la cantidad disponible."),
    ),
    "oats-substitute": (
        "household",
        ("One request, three choices", "Un pedido, tres opciones"),
        ("On a shared trip that offers substitutions, Ana can ask for the exact pack, name plain store-brand oats as a backup, or ask Mar to skip it. Mar can check Ana’s choice in the aisle. An invited adult with permission to request groceries can reply without buying a second subscription.", "En una compra compartida que admite sustituciones, Ana puede pedir el paquete exacto, aceptar avena natural de la marca del súper o pedirle a Mar que no compre avena. Mar puede consultar la respuesta en el pasillo. La persona adulta invitada puede responder si tiene permiso para pedir alimentos, sin pagar otra suscripción."),
        ("The shared oat request on iPhone shows the named alternative accepted by the requester.", "La solicitud de avena en el iPhone muestra la alternativa que aceptó quien hizo el pedido."),
    ),
    "same-pack": (
        "pricebook",
        ("Which pack did we buy last time?", "¿Qué presentación compramos la última vez?"),
        ("Open Buy this pack again from the in-store list options. Find a pack you confirmed before, choose how many you want and review the list change. You can also scan the code to look it up.", "Abre la opción para volver a comprar un paquete desde las opciones de la lista en la tienda. Busca una presentación que ya confirmaste, elige cuántos paquetes necesitas y revisa el cambio. También puedes buscarla con el código de barras."),
        ("The iPhone pack finder offers a name or code search and a barcode scan.", "La búsqueda de paquetes en el iPhone permite escribir el nombre o el código, o escanear el código de barras."),
    ),
    "receipt-again": (
        "receipt",
        ("Have I already added this receipt?", "¿Ya guardé este ticket?"),
        ("If you scan a receipt that looks familiar, open the earlier receipt. Was it the same trip? Link the items that match. If you shopped twice, mark the new receipt as a separate trip before you add food.", "Si escaneas un ticket que te suena, abre el anterior. ¿Es la misma compra? Une los productos que coinciden. Si fuiste dos veces al súper, marca el nuevo ticket como otra compra antes de guardar los alimentos."),
        ("The iPhone compares a possible earlier receipt with the new lines from the same store.", "El iPhone compara un posible ticket anterior con los nuevos renglones de la misma tienda."),
    ),
}


def zoom_note(stem, locale):
    notes = {
        "spinach-history": (
            "Spinach · 1 unit discarded on December 9. The batch code tells you which bag it was.",
            "Espinacas · Se desechó una unidad el 9 de diciembre. El código del lote identifica la bolsa."),
        "receipt-again": (
            "The receipt says “Black beans USD 2.40.” The saved line has no confirmed price. Compare both entries before adding more beans.",
            "«Black beans» es el texto del ticket para los frijoles negros. Los USD 2.40 impresos no están confirmados como precio pagado. Compara los dos registros."),
    }
    if stem not in notes:
        return ""
    return f' data-zoom-note="{escape(local(locale, *notes[stem]))}"'


def example(stem, locale, *, homepage=False):
    page, title, body, description = EXAMPLES[stem]

    def t(pair):
        return escape(local(locale, *pair))

    plan = (("Household Annual · U.S. subscription", "Hogar anual · suscripción de EE. UU.") if page == "household"
            else ("Free · U.S. and Mexico", "Gratis en México y EE. UU."))
    base = f"/assets/screens/{locale}/{stem}"
    links = {
        "trip-priority": ("See the in-store reminder", "Ver el aviso en la tienda"),
        "spinach-history": ("See what you threw away", "Ver lo que se desechó"),
    }
    link = (f'<a class="overview-text" href="{route(page, locale)}#{stem}">{t(links[stem])} <span aria-hidden="true">→</span></a>'
            if homepage else "")
    tag = "h3" if homepage else "h2"
    return f'''<section class="shopper-example se-{stem}" id="{stem}" aria-labelledby="{stem}-title">
    <div class="se-copy"><p class="se-plan">{t(plan)}</p><{tag} id="{stem}-title">{t(title)}</{tag}><p>{t(body)}</p>{link}</div>
    <a class="se-screen" data-zoom{zoom_note(stem, locale)} data-zoom-alt="{t(description)}" href="{base}.webp">
      <img src="{base}-detail.webp" width="720" height="480" loading="lazy" decoding="async" alt="{t(description)}">
      <span>{t(("Enlarge screen", "Ampliar pantalla"))} <span aria-hidden="true">↗</span></span></a></section>'''


def home_examples(locale):
    heading = local(locale, "Before your next grocery run", "Antes de tu próxima ida al súper")
    return f'''<section class="overview-width se-home" aria-labelledby="next-grocery-run">
    <h2 id="next-grocery-run">{heading}</h2><div class="se-home-pair">
    {example("trip-priority", locale, homepage=True)}{example("spinach-history", locale, homepage=True)}
    </div></section>'''

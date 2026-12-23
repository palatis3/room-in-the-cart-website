"""Reading order for the iPhone directory. Published feature anchors stay with each task."""

from typing import NamedTuple


class Chapter(NamedTuple):
    title: tuple[str, str]
    hint: tuple[str, str]
    tone: str
    image: str


# Short index labels describe the shopper's goal. A sample tells the reader
# what they'll find before they choose a chapter.
CHAPTERS = {
    "pantry": Chapter(("Pantry", "Despensa"), ("Food, amounts and dates", "Alimentos, cantidades y fechas"), "pear", "guide-pantry-square.webp"),
    "recipes": Chapter(("Dinner ideas", "Cenas"), ("Ideas from ingredients you have", "Ideas con lo que ya tienes"), "apricot", "feature-tacos-480.avif"),
    "shopping": Chapter(("Shopping", "Compras"), ("Lists, prices and the checkout total", "Listas, precios y total en caja"), "plum", "feature-groceries-small.webp"),
    "cooking": Chapter(("Cooking", "Cocina"), ("Recipe steps, timers and portions", "Pasos, tiempos y porciones"), "pear", "feature-pear-dinner.webp"),
    "pickup": Chapter(("Receipts", "Tickets"), ("Receipts and missing groceries", "Tickets y productos que faltaron"), "apricot", "guide-receipt-480.webp"),
    "records": Chapter(("History", "Historial"), ("Saved prices, orders and records", "Precios, pedidos y registros"), "blue", "feature-spinach-small.webp"),
    "household": Chapter(("Sharing", "Compartir"), ("Shared dinners, lists and requests", "Cenas, listas y pedidos compartidos"), "plum", "feature-pear-share.webp"),
    "settings": Chapter(("Settings", "Ajustes"), ("Language, currency and help", "Idioma, moneda y ayuda"), "blue", "feature-pear-detective.webp"),
}

# Display order can differ from the original numerical bookmarks. An error in
# this map is caught at build time, before an item can vanish from either page.
SECTIONS = {
    "pantry": (
        ("Add and find food", "Agregar y encontrar alimentos", "food-by-location count-one-shelf quick-pantry-check scan-package pantry-spreadsheet shelf-reference"),
        ("Keep track of what’s left", "Llevar la cuenta de lo que queda", "talk-or-type check-remaining-amount reserve-food restock-staples"),
        ("Choose what to use next", "Elegir qué usar primero", "what-can-i-make three-foods printed-package-date check-a-food-date spinach-history"),
    ),
    "recipes": (
        ("Save an idea", "Guardar una idea", "save-recipe-from-photo favorite-dinners import-recipe-link import-recipe-collection plan-three-dinners saved-dinner-proposal"),
        ("Check the ingredients", "Revisar los ingredientes", "match-pantry-ingredients covered-ingredients recipe-pack-cost remember-ingredient recipe-preferences"),
        ("Choose when to cook", "Elegir cuándo cocinar", "reschedule-dinner busy-nights no-shopping-dinner prep-calendar compare-four-nights"),
    ),
    "shopping": (
        ("Write the list", "Hacer la lista", "message-to-shopping-list enter-list product-backup reuse-shopping-list pantry-while-typing send-list-copy ask-at-home"),
        ("Compare prices", "Comparar precios", "compare-pack-sizes compare-two-stores compare-store-trips grocery-price-book same-pack check-pack-changes check-a-coupon"),
        ("In the aisle", "En el pasillo", "partial-pick list-by-aisle find-at-this-stop package-photo awake-in-store trip-priority next-stop"),
        ("Before checkout", "Antes de pagar", "picked-subtotal check-spending-cap trim-cart one-checkout-change weekly-budget"),
    ),
    "cooking": (
        ("At the stove", "Al cocinar", "follow-recipe-steps split-an-ingredient read-step-aloud cooking-timers cooking-step-note offer-cooking-step"),
        ("After the meal", "Después de comer", "record-ingredients-used correct-cooking count-leftovers leftover-labels smaller-dinner batch-cooking shared-leftover-portions"),
    ),
    "pickup": (
        ("Review the receipt", "Revisar el ticket", "review-receipt-photo finish-receipt-draft receipt-again receipt-prices repeat-receipt"),
        ("Check the order", "Revisar el pedido", "prepare-retailer-order record-shortages compare-replacement-offers track-a-refund missing-discount"),
        ("Adjust dinner", "Ajustar la cena", "short-pickup-portions choose-backup-dinner repair-this-week dinner-carryover share-cooking-notes"),
    ),
    "records": (
        ("Look something up", "Consultar compras anteriores", "actual-price recurring-shop saved-comparisons plan-to-payday pickup-history discard-reminders confirmed-order-change"),
        ("Keep a copy", "Guardar una copia", "export-records recover-records"),
        ("Use other iPhone tools", "Usar otras herramientas del iPhone", "dinner-widget copy-reminders add-dinner-to-calendar"),
    ),
    "household": (
        ("Understand access", "Saber quién tiene acceso", "plan-privately assign-planners choose-what-to-share"),
        ("Plan the week", "Planear la semana", "repeat-dinner-rotation compare-dinner-plans three-dinners-one-basket change-saved-week cost-of-saved-week propose-meal agree-on-dinners"),
        ("Coordinate a grocery trip", "Coordinar una ida al súper", "request-groceries oats-substitute shared-grocery-list ask-about-cupboard matching-requests last-call"),
    ),
    "settings": (
        ("Make it yours", "Ajustar tus preferencias", "language-and-currency spelling alerts-shortcuts share-into-app"),
        ("Get help", "Pedir ayuda", "lost-device permission-help"),
    ),
}

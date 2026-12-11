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
    "pantry": Chapter(("Check my pantry", "Revisar mi despensa"), ("Food, amounts and dates", "Alimentos, cantidades y fechas"), "pear", "guide-pantry-square.webp"),
    "recipes": Chapter(("Find a dinner", "Elegir la cena"), ("Ideas from ingredients you have", "Ideas con lo que ya tienes"), "apricot", "taco-table-mobile-200.avif"),
    "shopping": Chapter(("Shop for groceries", "Hacer el súper"), ("Lists, prices and the checkout total", "Listas, precios y total en caja"), "plum", "chapter-grocery-packs-400.webp"),
    "cooking": Chapter(("Cook and save leftovers", "Cocinar y guardar lo que sobra"), ("Recipe steps, timers and portions", "Pasos, tiempos y porciones"), "pear", "kitchen-print-400.webp"),
    "pickup": Chapter(("Check what came home", "Revisar qué llegó a casa"), ("Receipts and missing groceries", "Tickets y productos que faltaron"), "apricot", "guide-receipt-480.webp"),
    "records": Chapter(("Find a past purchase", "Consultar una compra anterior"), ("Saved prices, orders and records", "Precios, pedidos y registros"), "blue", "guide-budget-480.webp"),
    "household": Chapter(("Plan with someone", "Planear con alguien"), ("Shared dinners, lists and requests", "Cenas, listas y pedidos compartidos"), "plum", "hero-eggs-540.webp"),
    "settings": Chapter(("Set up my iPhone", "Configurar mi iPhone"), ("Language, currency and help", "Idioma, moneda y ayuda"), "blue", "app-icon.png"),
}

# Display order can differ from the original numerical bookmarks. An error in
# this map is caught at build time, before an item can vanish from either page.
SECTIONS = {
    "pantry": (
        ("Add and find food", "Agregar y encontrar alimentos", "food-by-location count-one-shelf scan-package pantry-spreadsheet shelf-reference"),
        ("Keep track of what’s left", "Llevar la cuenta de lo que queda", "talk-or-type check-remaining-amount reserve-food restock-staples"),
        ("Choose what to use next", "Elegir qué usar primero", "what-can-i-make printed-package-date check-a-food-date spinach-history"),
    ),
    "recipes": (
        ("Save an idea", "Guardar una idea", "save-recipe-from-photo import-recipe-link import-recipe-collection plan-three-dinners saved-dinner-proposal"),
        ("Check the ingredients", "Revisar los ingredientes", "match-pantry-ingredients covered-ingredients remember-ingredient recipe-preferences"),
        ("Choose when to cook", "Elegir cuándo cocinar", "reschedule-dinner prep-calendar"),
    ),
    "shopping": (
        ("Write the list", "Hacer la lista", "message-to-shopping-list enter-list reuse-shopping-list pantry-while-typing send-list-copy"),
        ("Compare prices", "Comparar precios", "compare-pack-sizes compare-two-stores grocery-price-book same-pack check-a-coupon"),
        ("In the aisle", "En el pasillo", "partial-pick list-by-aisle find-at-this-stop package-photo awake-in-store trip-priority next-stop"),
        ("Before checkout", "Antes de pagar", "picked-subtotal check-spending-cap one-checkout-change weekly-budget"),
    ),
    "cooking": (
        ("At the stove", "Al cocinar", "follow-recipe-steps split-an-ingredient read-step-aloud cooking-timers cooking-step-note offer-cooking-step"),
        ("After the meal", "Después de comer", "record-ingredients-used correct-cooking count-leftovers smaller-dinner batch-cooking shared-leftover-portions"),
    ),
    "pickup": (
        ("Review the receipt", "Revisar el ticket", "review-receipt-photo finish-receipt-draft receipt-again receipt-prices repeat-receipt"),
        ("Check the order", "Revisar el pedido", "prepare-retailer-order record-shortages compare-replacement-offers track-a-refund"),
        ("Adjust dinner", "Ajustar la cena", "short-pickup-portions choose-backup-dinner dinner-carryover share-cooking-notes"),
    ),
    "records": (
        ("Look something up", "Consultar compras anteriores", "actual-price saved-comparisons pickup-history confirmed-order-change"),
        ("Keep a copy", "Guardar una copia", "export-records recover-records"),
        ("Use other iPhone tools", "Usar otras herramientas del iPhone", "dinner-widget copy-reminders add-dinner-to-calendar"),
    ),
    "household": (
        ("Understand access", "Saber quién tiene acceso", "plan-privately assign-planners choose-what-to-share"),
        ("Plan the week", "Planear la semana", "repeat-dinner-rotation compare-dinner-plans three-dinners-one-basket change-saved-week cost-of-saved-week propose-meal"),
        ("Coordinate a grocery trip", "Coordinar una ida al súper", "request-groceries oats-substitute shared-grocery-list ask-about-cupboard matching-requests last-call"),
    ),
    "settings": (
        ("Make it yours", "Ajustar tus preferencias", "language-and-currency spelling alerts-shortcuts share-into-app"),
        ("Get help", "Pedir ayuda", "lost-device permission-help"),
    ),
}

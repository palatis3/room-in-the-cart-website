"""Canonical destinations and display names for the two public locales."""
LOCALES = ("en-US", "es-MX")
ROUTES = {
    "restock": ("/tools/pantry-restock-checklist/", "/es/herramientas/que-falta-en-la-despensa/"),
    "secondstore": ("/tools/second-store-trip-calculator/", "/es/herramientas/conviene-ir-a-otra-tienda/"),
    "batch": ("/iphone/batch-cooking-planner/", "/es/iphone/plan-de-cocina-por-lotes/"),
    "pricebook": ("/iphone/grocery-price-book/", "/es/iphone/historial-de-precios-del-super/"),
    "period": ("/iphone/weekly-grocery-budget/", "/es/iphone/presupuesto-semanal-del-super/"),
    "shared": ("/iphone/shared-grocery-list/", "/es/iphone/lista-del-super-compartida/"),
    "home": ("/", "/es/"),
    "features": ("/features/", "/es/funciones/"),
    "free": ("/free/", "/es/plan-gratis/"),
    "household": ("/household/", "/es/plan-hogar/"),
    "food": ("/iphone/food-inventory/", "/es/iphone/inventario-de-alimentos/"),
    "library": ("/iphone/recipe-organizer/", "/es/iphone/organizador-de-recetas/"),
    "shopping": ("/iphone/grocery-shopping/", "/es/iphone/compras-del-super/"),
    "calculator": ("/tools/pack-calculator/", "/es/herramientas/comparar-paquetes/"),
    "estimate": ("/tools/grocery-cost-estimator/", "/es/herramientas/calcular-gasto-del-super/"),
    "list": ("/grocery-list/", "/es/lista-del-super/"),
    "pantry": ("/pantry-inventory/", "/es/inventario-de-despensa/"),
    "meals": ("/meal-planner/", "/es/plan-de-comidas/"),
    "recipes": ("/recipes/", "/es/recetas/"),
    "receipt": ("/receipt-to-pantry/", "/es/del-ticket-a-la-despensa/"),
    "scaler": ("/tools/recipe-scaler/", "/es/herramientas/calculadora-de-porciones/"),
    "pickup": ("/grocery-pickup-shortages/", "/es/compra-del-super-incompleta/"),
    "contact": ("/contact/", "/es/contacto/"),
}
NAMES = {
    "restock": ("Pantry restock checklist", "Lista para reponer la despensa"),
    "secondstore": ("Second-store trip calculator", "Calculadora para comparar dos paradas"),
    "batch": ("Batch cooking for the week", "Cocinar por tandas para la semana"),
    "pricebook": ("Grocery price book", "Historial de precios del súper"),
    "period": ("Weekly grocery budget", "Presupuesto semanal del súper"),
    "shared": ("Shared grocery list", "Lista del súper compartida"),
    "features": ("iPhone features", "Funciones para iPhone"),
    "free": ("Free plan", "Plan gratis"),
    "household": ("Household plan", "Plan Hogar"),
    "food": ("Pantry, fridge and freezer", "Despensa, refri y congelador"),
    "library": ("Recipe organizer and cooking", "Recetario y modo cocina"),
    "shopping": ("Shopping with your iPhone", "De compras con tu iPhone"),
    "scaler": ("Recipe serving calculator", "Calculadora de porciones"),
    "pickup": ("When groceries are missing", "Cuando faltan productos del súper"),
    "home": ("Home", "Inicio"), "calculator": ("Pack calculator", "Calculadora de paquetes"),
    "estimate": ("Grocery cost estimator", "Calculadora del gasto del súper"),
    "list": ("Grocery list", "Lista del súper"), "pantry": ("Pantry inventory", "Inventario de despensa"),
    "meals": ("Meal planner", "Plan de comidas"), "recipes": ("Saved recipes", "Recetas guardadas"),
    "receipt": ("Receipt to pantry", "Del ticket a la despensa"), "contact": ("Contact", "Contacto"),
}


# The first four are the shortcuts in the header. All nine appear in the directory.
WEB_TOOLS = (
    ("meals", "?from=tools#ingredient-dinners", "Find dinner by ingredient", "Buscar qué cenar con lo que tengo"),
    ("pantry", "#worksheet", "Edit my pantry inventory", "Editar mi despensa"),
    ("calculator", "#pack-calculator", "Compare pack prices", "Comparar precios de paquetes"),
    ("estimate", "#trip-estimator", "Estimate grocery cost", "Calcular el gasto del súper"),
    ("list", "#worksheet", "Make a grocery list", "Hacer mi lista del súper"),
    ("restock", "#restock-checklist", "Check what to restock", "Revisar qué hace falta"),
    ("secondstore", "#second-store-calculator", "Is a second stop worth it?", "¿Conviene ir a otra tienda?"),
    ("scaler", "#card-servings", "Adjust recipe servings", "Ajustar las porciones"),
    ("recipes", "#recipe-card", "Tomato eggs for two", "Huevos con jitomate para dos"),
)


HOUSEHOLD_STOREFRONT_NOTE = (
    "Household Annual is planned for the U.S. App Store. New annual subscriptions are currently unavailable in Mexico.",
    "El plan Hogar anual está previsto para el App Store de EE. UU. Por ahora no se pueden contratar nuevas suscripciones anuales en México.",
)


def guide_offer(locale, en_feature, es_feature):
    invitation = local(locale, "Try it here for free.", "Prueba el ejemplo gratis.")
    feature = local(locale, en_feature, es_feature)
    offer = local(locale,
                  "Household is planned at USD 49.99 a year in the U.S. New subscriptions are unavailable in Mexico.",
                  "El plan Hogar está previsto en EE. UU. por USD 49.99 al año. En México aún no se puede contratar.")
    region = local(locale, "U.S. only · USD 49.99/year", "Solo EE. UU. · USD 49.99 al año")
    return (f'<div class="guide-offer"><p><strong>{invitation}</strong> {feature}</p>'
            f'<details><summary>{region}</summary><p>{offer}</p></details>'
            f'<a href="{route("free", locale)}#compare-plans">{local(locale, "Compare plans", "Compara los planes")}</a></div>')


def local(locale, en, es):
    return es if locale == "es-MX" else en


def route(key, locale):
    return local(locale, *ROUTES[key])


def label(key, locale):
    return local(locale, *NAMES[key])


def help_url(topic, locale):
    return "https://help.roominthecart.com/" + topic + local(locale, "?lang=en#en", "?lang=es#es")

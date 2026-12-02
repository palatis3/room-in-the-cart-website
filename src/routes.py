"""Canonical destinations and display names for the two public locales."""
LOCALES = ("en-US", "es-MX")
ROUTES = {
    "home": ("/", "/es/"),
    "features": ("/features/", "/es/funciones/"),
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
    "features": ("iPhone features", "Funciones para iPhone"),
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


def local(locale, en, es):
    return es if locale == "es-MX" else en


def route(key, locale):
    return local(locale, *ROUTES[key])


def label(key, locale):
    return local(locale, *NAMES[key])

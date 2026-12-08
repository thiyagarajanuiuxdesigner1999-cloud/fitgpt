"""Built-in food list (approximate values per portion), with a focus on Indian meals.

Values are typical home-style estimates for one portion; they are a guide, not lab data.
"""

# name, portion, kcal, protein g, carbs g, fat g, tags
_RAW = [
    # South Indian
    ("Idli", "2 pieces", 116, 4, 24, 0.4, "south indian breakfast veg"),
    ("Plain dosa", "1 piece", 168, 4, 29, 4, "south indian breakfast veg"),
    ("Masala dosa", "1 piece", 360, 7, 52, 14, "south indian breakfast veg"),
    ("Ragi dosa", "2 pieces", 260, 7, 44, 6, "south indian breakfast veg millet"),
    ("Rava upma", "1 cup", 250, 6, 38, 8, "south indian breakfast veg"),
    ("Ven pongal", "1 cup", 290, 8, 40, 11, "south indian breakfast veg"),
    ("Medu vada", "2 pieces", 280, 8, 26, 16, "south indian snack veg"),
    ("Uttapam", "1 piece", 210, 6, 34, 5, "south indian breakfast veg"),
    ("Appam", "2 pieces", 240, 4, 46, 4, "south indian breakfast veg"),
    ("Sambar", "1 cup", 140, 7, 20, 4, "south indian veg"),
    ("Rasam", "1 cup", 60, 2, 9, 2, "south indian veg"),
    ("Coconut chutney", "2 tbsp", 70, 1, 3, 6, "south indian veg"),
    ("Peanut chutney", "2 tbsp", 120, 5, 5, 9, "south indian veg"),
    ("Curd rice", "1 cup", 230, 7, 36, 6, "south indian lunch veg"),
    ("Lemon rice", "1 cup", 260, 4, 44, 7, "south indian lunch veg"),
    ("Ragi mudde", "1 ball", 210, 5, 45, 1, "south indian millet veg"),
    ("Chicken chettinad", "1 bowl", 360, 32, 8, 22, "south indian chicken"),
    ("Fish curry", "1 bowl", 250, 26, 8, 13, "south indian fish"),
    ("Kerala parotta", "1 piece", 260, 5, 34, 12, "south indian"),
    # North Indian
    ("Chapati", "1 piece", 105, 3, 18, 2.5, "north indian roti veg"),
    ("Phulka", "1 piece", 70, 2.5, 14, 0.5, "north indian roti veg"),
    ("Paratha", "1 piece", 210, 4, 28, 9, "north indian breakfast veg"),
    ("Aloo paratha", "1 piece", 290, 6, 40, 12, "north indian breakfast veg"),
    ("Poha", "1 cup", 250, 5, 42, 7, "breakfast veg"),
    ("Dal tadka", "1 bowl", 180, 9, 24, 5, "north indian dal veg"),
    ("Rajma", "1 bowl", 210, 11, 30, 5, "north indian veg"),
    ("Chole", "1 bowl", 240, 11, 32, 8, "north indian veg"),
    ("Paneer bhurji", "1 bowl", 290, 18, 6, 22, "north indian paneer veg"),
    ("Palak paneer", "1 bowl", 270, 14, 9, 20, "north indian paneer veg"),
    ("Paneer tikka", "6 pieces", 300, 22, 8, 20, "north indian paneer veg snack"),
    ("Butter chicken", "1 bowl", 440, 30, 12, 30, "north indian chicken"),
    ("Chicken curry", "1 bowl", 320, 28, 8, 19, "chicken curry"),
    ("Tandoori chicken", "2 pieces", 280, 36, 4, 13, "north indian chicken"),
    ("Chicken biryani", "1 plate", 490, 24, 62, 16, "biryani chicken rice"),
    ("Veg biryani", "1 plate", 400, 9, 64, 12, "biryani rice veg"),
    ("Egg curry", "2 eggs + gravy", 280, 14, 9, 20, "egg curry"),
    ("Mixed vegetables", "1 serving", 160, 4, 18, 8, "sabzi veg"),
    ("Aloo gobi", "1 bowl", 180, 4, 22, 9, "sabzi veg"),
    ("Bhindi fry", "1 bowl", 150, 3, 14, 9, "sabzi veg"),
    ("Khichdi", "1 bowl", 260, 9, 42, 6, "veg"),
    ("Samosa", "1 piece", 260, 4, 30, 14, "snack veg"),
    ("Dhokla", "4 pieces", 160, 6, 26, 4, "snack veg gujarati"),
    # Staples
    ("Rice", "1 cup", 200, 4, 44, 0.5, "rice staple veg"),
    ("Brown rice", "1 cup", 215, 5, 45, 1.8, "rice staple veg"),
    ("Jeera rice", "1 cup", 240, 4, 44, 5, "rice veg"),
    ("Oats", "1 bowl (40 g)", 150, 5, 27, 3, "breakfast veg"),
    ("Masala oats", "1 bowl", 200, 6, 30, 6, "breakfast veg"),
    ("Brown bread", "2 slices", 140, 6, 24, 2, "bread veg"),
    ("Peanut butter", "1 tbsp", 95, 4, 3, 8, "spread veg"),
    ("Muesli with milk", "1 bowl", 290, 10, 48, 7, "breakfast veg"),
    ("Sweet potato", "1 medium", 115, 2, 27, 0.2, "veg carb"),
    ("Quinoa", "1 cup", 220, 8, 39, 3.5, "veg carb"),
    # Protein
    ("Boiled eggs", "2 large", 140, 12, 1, 10, "egg protein"),
    ("Egg whites", "4 large", 68, 14, 1, 0, "egg protein"),
    ("Omelette", "2 eggs", 190, 13, 2, 15, "egg breakfast"),
    ("Grilled chicken breast", "150 g", 250, 46, 0, 6, "chicken protein"),
    ("Chicken tikka", "6 pieces", 260, 34, 5, 11, "chicken snack"),
    ("Fish fry", "2 pieces", 280, 24, 8, 17, "fish"),
    ("Grilled fish", "150 g", 210, 36, 0, 7, "fish protein"),
    ("Paneer", "100 g", 265, 18, 3, 20, "paneer protein veg"),
    ("Tofu", "100 g", 145, 15, 3, 8, "protein veg vegan"),
    ("Soya chunks curry", "1 bowl", 220, 24, 16, 7, "protein veg"),
    ("Sprouts salad", "1 bowl", 140, 10, 22, 1, "salad protein veg"),
    ("Whey protein", "1 scoop", 120, 24, 3, 1.5, "protein shake supplement"),
    ("Greek yogurt", "1 cup", 150, 15, 8, 6, "protein dairy veg"),
    ("Curd", "1 cup", 100, 6, 8, 5, "dairy veg"),
    ("Milk", "1 glass (250 ml)", 150, 8, 12, 8, "dairy veg"),
    ("Buttermilk", "1 glass", 40, 2, 5, 1, "dairy veg drink"),
    ("Lassi", "1 glass", 220, 7, 34, 6, "dairy veg drink"),
    # Fruit, nuts, snacks
    ("Banana", "1 medium", 105, 1.3, 27, 0.4, "fruit veg"),
    ("Apple", "1 medium", 95, 0.5, 25, 0.3, "fruit veg"),
    ("Mango", "1 cup", 100, 1.4, 25, 0.6, "fruit veg"),
    ("Papaya", "1 cup", 60, 0.7, 15, 0.4, "fruit veg"),
    ("Orange", "1 medium", 62, 1.2, 15, 0.2, "fruit veg"),
    ("Dates", "3 pieces", 70, 0.6, 18, 0.1, "fruit veg"),
    ("Almonds", "10 pieces", 70, 2.6, 2.5, 6, "nuts veg"),
    ("Mixed nuts", "30 g", 180, 5, 7, 16, "nuts veg"),
    ("Roasted chana", "30 g", 110, 6, 18, 2, "snack protein veg"),
    ("Makhana", "1 cup", 110, 4, 20, 0.5, "snack veg"),
    ("Protein bar", "1 bar", 200, 20, 20, 7, "snack protein"),
    ("Biscuits", "4 pieces", 180, 2, 26, 8, "snack veg"),
    ("Tea with milk and sugar", "1 cup", 70, 2, 10, 2, "drink veg"),
    ("Black coffee", "1 cup", 5, 0.3, 0, 0, "drink veg"),
    ("Coffee with milk", "1 cup", 80, 3, 9, 3, "drink veg"),
    ("Fresh lime soda", "1 glass", 90, 0, 23, 0, "drink veg"),
    ("Green salad", "1 bowl", 50, 2, 9, 0.5, "salad veg"),
    ("Ghee", "1 tsp", 45, 0, 0, 5, "fat veg"),
    # Common international
    ("Peanut butter toast", "2 slices", 330, 13, 30, 18, "breakfast veg"),
    ("Chicken sandwich", "1 sandwich", 380, 26, 36, 14, "snack chicken"),
    ("Veg sandwich", "1 sandwich", 280, 9, 40, 9, "snack veg"),
    ("Pasta in red sauce", "1 plate", 420, 13, 70, 10, "veg"),
    ("Pizza slice", "1 slice", 285, 12, 36, 10, "veg fast food"),
    ("Burger", "1 burger", 500, 25, 45, 25, "fast food"),
    ("French fries", "medium", 365, 4, 48, 17, "fast food veg"),
]

FOODS = [
    {"name": n, "portion": p, "kcal": k, "protein_g": pr, "carbs_g": c, "fat_g": f, "tags": t}
    for n, p, k, pr, c, f, t in _RAW
]
BY_NAME = {f["name"].lower(): f for f in FOODS}


def search(q: str = "", limit: int = 30) -> list[dict]:
    q = q.strip().lower()
    if not q:
        return FOODS[:limit]
    starts = [f for f in FOODS if f["name"].lower().startswith(q)]
    contains = [f for f in FOODS if f not in starts and (q in f["name"].lower() or q in f["tags"])]
    return (starts + contains)[:limit]

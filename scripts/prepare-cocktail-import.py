"""Extract the owner-confirmed cocktail offer from the saved production reference.

This produces migration evidence only. Application offer content comes from Contentful.
Saved WordPress scripts are never executed.
"""
from html.parser import HTMLParser
from pathlib import Path
import json
import re


class CocktailParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.active_depth = 0
        self.capture = None
        self.buffer = []
        self.groups = []
        self.current = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag not in {"img", "br", "meta", "link", "input", "hr", "source", "wbr"}:
            self.stack.append(tag)
        if attrs.get("data-elementor-id") == "7988":
            self.active_depth = len(self.stack)
        if not self.active_depth:
            return
        classes = attrs.get("class", "").split()
        kind = "heading" if tag == "h2" else None
        for name in ["title", "price", "description"]:
            if "elementor-price-list-" + name in classes:
                kind = name
        if kind:
            self.capture = (tag, len(self.stack), kind)
            self.buffer = []

    def handle_data(self, data):
        if self.capture:
            self.buffer.append(data)

    def handle_endtag(self, tag):
        if self.capture and self.capture[:2] == (tag, len(self.stack)):
            kind = self.capture[2]
            text = re.sub(r"\s+", " ", "".join(self.buffer)).strip()
            if kind == "heading" and text != "KOKTEL KARTA":
                self.groups.append({"title": text, "drinks": []})
            elif kind == "title":
                self.current = {"title": text}
                self.groups[-1]["drinks"].append(self.current)
            elif kind == "description":
                self.current["descriptionSR"] = text
            elif kind == "price":
                prices = [int(value) for value in re.findall(r"\d+", text)]
                self.current["price"] = prices[0]
                if len(prices) == 2:
                    self.current["priceAlternative"] = prices[1]
            self.capture = None
        if self.stack and self.stack[-1] == tag:
            if len(self.stack) == self.active_depth:
                self.active_depth = 0
            self.stack.pop()


project = Path(__file__).resolve().parents[1]
source = next(project.parent.glob("*Petrus.html"))
parser = CocktailParser()
parser.feed(source.read_text())
# Display names as supplied by the owner; case changes are presentation in the app.
names = [
    ["FORBIDDEN KISS", "Lala's Mint Passion", "Rolling Stone", "Strawberry Cheesecake", "Call Passion"],
    ["Gimlet", "Negroni", "Americano", "Daiquiri", "Old Fashioned", "Espresso Martini", "Margarita", "Moscow Mule", "Cosmopolitan", "Whiskey Sour", "French 75"],
    ["Esto Es Mexico", "Burning Mango", "Bombay Masterclass", "Cherry Sparkle", "Christmas in Lynchburg"],
    ["Aperol Spritz", "Hugo Spritz"],
    ["Mojito Classic", "Hurricane", "Piña Colada", "Mai-Tai", "Penicillin", "Bourbon Peach Smash", "Black Devil Ice Tea", "Long Island Ice Tea", "Amaretto Sour", "Unusual Sour", "Cherry Bitterinho", "Apricot Margarita", "Passion Martini", "Raspberry Collins", "Paloma"],
    ["Virgin Piña Colada", "Virgin Mai-Tai", "Virgin Mojito"],
]
group_ids = ["j3j6Ce04T6S8zURj34MEV", "6kyjj2nhcWWqV2MnaeDZeV", "4KNOkoshW8ZzeiRDkPKcGt", "7KEoL9iDqRHyJsfmsKKXHX", "5bcv3NhiYyqYkhbOy3CzRM", "65KPYJrZMTTeJcwgW9XW99"]
assert len(parser.groups) == len(names) == 6
for group, titles, group_id in zip(parser.groups, names, group_ids):
    assert len(group["drinks"]) == len(titles)
    group["id"] = group_id
    for drink, title in zip(group["drinks"], titles):
        assert drink["title"].casefold() == title.casefold(), (drink["title"], title)
        drink["title"] = title
        assert "descriptionSR" in drink and "price" in drink
result = {
    "environment": "stage",
    "source": "Owner-confirmed cocktail list and saved production HTML supplied in this conversation",
    "translationPolicy": "Only Serbian descriptions are approved. Existing other-language descriptions are preserved; new descriptions remain absent until supplied. Cocktail names are proper names shared across locales.",
    "rootId": "6dOE9wVFvH9i6Y1AEhOznk",
    "groups": parser.groups,
}
(project / "migration/cocktail-import.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print("Prepared", sum(len(group["drinks"]) for group in parser.groups), "cocktails in 6 ordered groups")

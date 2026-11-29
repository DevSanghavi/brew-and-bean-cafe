/* ============================================================================
   FILE   : JS/data.js
   UNIT   : Unit 5  (JSON)  -- the WHOLE file uses Unit 5 only.
   PURPOSE: Holds ALL the café's data (info, opening hours, menu items, coupons)
            as JSON TEXT, and converts it into a JavaScript object.

   WHY IS THE JSON INSIDE A .js FILE?
     Browsers block reading a separate data.json when you open index.html by
     double-clicking (file://). Keeping the JSON text inside a JS string lets
     the site run without any web server. On a real server you would instead
     use:  fetch("data/menu.json")  or  $.getJSON("data/menu.json").

   IF YOU CHANGE THIS FILE:
     * Edit a price / name / description  -> menu cards and cart change on the site.
     * Add a new item to "menu"           -> a new card appears (add its picture
                                              in /images and set "image").
     * Edit "hours"                       -> the Opening Hours table changes.
     * Break the JSON syntax (a missing comma, single quotes, a trailing comma)
       -> JSON.parse() fails, and the catch block below shows an error banner.
   ============================================================================ */

/* ---- 5.3 JSON syntax: object { }, array [ ], string, number, boolean, null,
        nested objects, array of objects. Keys use double quotes, no comments
        and no trailing commas are allowed INSIDE the JSON text. ---- */
const CAFE_JSON_TEXT = `{
  "cafe": {
    "name": "Brew & Bean Café",
    "tagline": "Small-batch coffee, fresh bakes, big smiles.",
    "phone": "+91 98765 43210",
    "email": "hello@brewandbean.example",
    "established": 2019,
    "address": {
      "line1": "12, Koregaon Park Road",
      "city": "Pune",
      "state": "Maharashtra",
      "pin": "411001"
    },
    "hours": [
      { "dayIndex": 1, "day": "Monday",    "open": "08:00", "close": "22:00" },
      { "dayIndex": 2, "day": "Tuesday",   "open": "08:00", "close": "22:00" },
      { "dayIndex": 3, "day": "Wednesday", "open": "08:00", "close": "22:00" },
      { "dayIndex": 4, "day": "Thursday",  "open": "08:00", "close": "22:00" },
      { "dayIndex": 5, "day": "Friday",    "open": "08:00", "close": "23:30" },
      { "dayIndex": 6, "day": "Saturday",  "open": "09:00", "close": "23:30" },
      { "dayIndex": 0, "day": "Sunday",    "open": "09:00", "close": "21:00" }
    ]
  },
  "categories": ["Coffee", "Tea", "Bakery", "Snacks"],
  "menu": [
    { "id": 1,  "name": "Espresso",            "category": "Coffee", "price": 120, "veg": true,  "image": "espresso.svg",
      "tags": ["strong"],               "description": "A short, bold shot of our house blend with a thick golden crema." },
    { "id": 2,  "name": "Cappuccino",          "category": "Coffee", "price": 160, "veg": true,  "image": "cappuccino.svg",
      "tags": ["bestseller", "classic"], "description": "Equal parts espresso, steamed milk and velvety foam." },
    { "id": 3,  "name": "Café Latte",          "category": "Coffee", "price": 170, "veg": true,  "image": "latte.svg",
      "tags": ["mild", "classic"],       "description": "Smooth espresso layered with plenty of creamy steamed milk." },
    { "id": 4,  "name": "Caramel Cold Coffee", "category": "Coffee", "price": 190, "veg": true,  "image": "cold-coffee.svg",
      "tags": ["bestseller", "sweet", "cold"], "description": "Chilled coffee blended with ice, milk and caramel syrup." },
    { "id": 5,  "name": "Masala Chai",         "category": "Tea",    "price": 80,  "veg": true,  "image": "masala-chai.svg",
      "tags": ["bestseller", "spicy"],  "description": "Kadak Indian tea brewed with ginger, cardamom and milk." },
    { "id": 6,  "name": "Green Tea",           "category": "Tea",    "price": 100, "veg": true,  "image": "green-tea.svg",
      "tags": ["light", "healthy"],     "description": "Light, refreshing green tea leaves with a hint of lemon." },
    { "id": 7,  "name": "Butter Croissant",    "category": "Bakery", "price": 140, "veg": true,  "image": "croissant.svg",
      "tags": ["sweet", "classic"],     "description": "Flaky, golden and baked fresh every morning." },
    { "id": 8,  "name": "Chocolate Brownie",   "category": "Bakery", "price": 150, "veg": true,  "image": "brownie.svg",
      "tags": ["bestseller", "sweet"],  "description": "Rich, fudgy brownie made with dark chocolate." },
    { "id": 9,  "name": "Blueberry Muffin",    "category": "Bakery", "price": 130, "veg": true,  "image": "muffin.svg",
      "tags": ["sweet"],                "description": "Soft vanilla muffin packed with juicy blueberries." },
    { "id": 10, "name": "Veg Grilled Sandwich","category": "Snacks", "price": 180, "veg": true,  "image": "veg-sandwich.svg",
      "tags": ["savoury"],              "description": "Grilled bread with cheese, tomato, cucumber and mint chutney." },
    { "id": 11, "name": "Chicken Cheese Sandwich","category": "Snacks", "price": 230, "veg": false, "image": "chicken-sandwich.svg",
      "tags": ["savoury"],              "description": "Juicy shredded chicken and melted cheese in toasted bread." },
    { "id": 12, "name": "Peri-Peri Fries",     "category": "Snacks", "price": 150, "veg": true,  "image": "fries.svg",
      "tags": ["savoury", "spicy"],     "description": "Crispy fries tossed in spicy peri-peri seasoning." }
  ],
  "coupons": {
    "BREW10": 10,
    "BEAN20": 20
  },
  "taxPercent": 5,
  "currentOffer": null
}`;

/* ---- 5.1 / 5.2  JSON.parse(): TEXT -> JavaScript OBJECT.
        5.2 "How to check your JSON": wrap JSON.parse in try / catch.        */
function parseCafeData(jsonText) {
    try {
        return JSON.parse(jsonText);
    } catch (error) {
        // Invalid JSON ends up here. We show an error and return a safe empty object
        // so the rest of the website does not crash.
        console.error("Invalid JSON in data.js:", error.message);
        document.addEventListener("DOMContentLoaded", function () {
            const banner = document.createElement("div");
            banner.className = "alert alert-danger m-0 text-center rounded-0";
            banner.textContent =
                "Menu data could not be loaded (invalid JSON): " +
                error.message;
            document.body.prepend(banner);
        });
        return {
            cafe: { hours: [], address: {} },
            categories: [],
            menu: [],
            coupons: {},
            taxPercent: 0,
        };
    }
}

/* One global object that app.js and jq.js read from.
   Access examples (5.3 "Accessing JSON data"):
     CAFE_DATA.cafe.name            -> dot notation   (nested object)
     CAFE_DATA.cafe["phone"]        -> bracket notation
     CAFE_DATA.menu[0].name         -> array index, then key
     CAFE_DATA.cafe.address.city    -> nested objects                       */
const CAFE_DATA = parseCafeData(CAFE_JSON_TEXT);

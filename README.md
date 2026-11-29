# ☕ Brew & Bean Café

A college project: a **static, 3-page café website** for a café in Pune, built with HTML5, Bootstrap 5, JavaScript, the DOM, jQuery and JSON.

## ✨ Features

- **Home:** carousel, café story, animated counters, "Open now / Closed" badge, mood quiz, opening-hours table, reviews
- **Menu:** 12 items with search, category filter, sort and veg-only filter, a cart with coupons, and an order receipt shown as JSON
- **Contact:** table reservation form with validation, feedback form with multi-file upload, event packages table, map and FAQ

## 🚀 Getting Started

### Step 1: Add jQuery (important)

Put the real jQuery file at `JS/jquery.js` (replace the placeholder file).
Download it from [jquery.com](https://jquery.com). Version 3.7.1 is recommended. Version 4.x also works.

### Step 2: Run the project

**Option A (simplest):** double-click `index.html`.

**Option B (recommended):** run a tiny web server so AJAX text loading works:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. You can also use the **Live Server** extension in VS Code.

> Without a server everything works **except** the two AJAX texts on the home page (Today's Special and Barista's tip). They show built-in fallback text instead.
> The map on the contact page needs an internet connection.

## 📁 Folder Map

| Path | Purpose |
|------|---------|
| `index.html` | Home: carousel, story, counters, quiz, hours table, reviews |
| `menu.html` | Menu: filters, search, sort, cart, order receipt (JSON) |
| `contact.html` | Table reservation, feedback form with file upload, packages table, map |
| `css/style.css` | Theme (change colours in BLOCK 1) |
| `css/bootstrap.min.css` | Bootstrap 5.3.3 (local copy, works offline) |
| `JS/jquery.js` | ⚠️ **You add this** (the jQuery library) |
| `JS/bootstrap.bundle.min.js` | Bootstrap 5.3.3 JavaScript (local copy) |
| `JS/data.js` | Unit 5: all café data as JSON text |
| `JS/app.js` | Units 2 & 3: JavaScript basics, DOM and events |
| `JS/jq.js` | Unit 4: jQuery effects and events |
| `data/*.txt` | Text files loaded with jQuery AJAX |
| `images/*.svg` | All pictures (drawn as SVG, no downloads needed) |

## 📚 Which Unit Is Where

| Unit | Topic | Where it is used |
|------|-------|------------------|
| **Unit 1** | HTML5 + Bootstrap | The 3 `.html` files: semantic tags, `img`, tables with `colgroup`, `iframe`, all form types, file upload, grid, offset/order, carousel, offcanvas, modal, inline and horizontal forms |
| **Unit 2** | JavaScript basics | `JS/app.js` sections 1, 3, 5–9: data types, loops, functions, arrays, objects, classes, RegExp |
| **Unit 3** | DOM | `JS/app.js` sections 4–9: `getElementById`, `createElement`, `appendChild`, `insertBefore`, `replaceChild`, `remove`, events, bubbling, capturing, delegation, custom events, form validation |
| **Unit 4** | jQuery | `JS/jq.js`: selectors, events, effects, AJAX, DOM manipulation, traversing |
| **Unit 5** | JSON | `JS/data.js` and the save/receipt code in `app.js`: `JSON.parse`, `JSON.stringify`, nested objects, arrays, `localStorage` |

## 🧪 Try These

- **Home:** press *Suggest something*, *Another fact*, *Claim welcome offer*.
- **Menu:** search `chai`, click the category buttons, double-click a picture (❤), press `/` to focus the search box, add items, use coupon `BREW10`, place an order.
- **Contact:** click *Fill sample data* then *Reserve table*. Try Sunday 9:30 PM (the café is closed).
- Open the browser Console (`F12`) to see the "Page audit" printed by `app.js`.
- **Footer:** *Show layout outlines* draws a box around every element (`$("*")`).

## 🛠️ Change the Content

- Menu items, prices, opening hours, coupons → `JS/data.js` (JSON)
- Colours → `css/style.css` (BLOCK 1)
- Text of pages → the `.html` files

## 🧰 Tech Stack

HTML5 · CSS3 · Bootstrap 5.3.3 · JavaScript (ES6) · jQuery · JSON
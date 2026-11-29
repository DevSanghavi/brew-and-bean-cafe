/* ============================================================================
   FILE   : JS/app.js
   UNITS  : Unit 2 (JavaScript basics)  +  Unit 3 (DOM & events)
            ( + Unit 5 JSON.stringify / JSON.parse for saving data )
            This file is plain JavaScript - it does NOT use jQuery.
   PURPOSE: All the "brain" of the website: cart logic, building the menu cards,
            form validation, opening hours, counters and the quiz.

   FILE MAP (search for the "SECTION" word):
     SECTION 1  Constants, regular expressions, helper functions   (Unit 2)
     SECTION 2  Saving / loading JSON in the browser               (Unit 5)
     SECTION 3  Cart class, Reservation constructor                (Unit 2 objects)
     SECTION 4  Small DOM helpers                                  (Unit 3)
     SECTION 5  Form validation (RegExp + constraint validation)   (Units 2 & 3)
     SECTION 6  Features for every page (nav, footer, events)      (Unit 3)
     SECTION 7  HOME page features
     SECTION 8  MENU page features
     SECTION 9  CONTACT page features
     SECTION 10 Start-up: decides what to run on which page

   HOW THE PAGES TALK TO jq.js (Unit 4):
     app.js sends two custom events:  "menu:rendered"  and  "cart:changed".
     jq.js listens to them and adds effects (toast message, filters, ribbons).

   IF YOU CHANGE SOMETHING:
     * Change a rule in SECTION 1 (GST, patterns) -> prices / validation change.
     * Change buildMenuCard() in SECTION 8        -> the look of every menu card changes.
     * Change validateField() in SECTION 5        -> the error messages / rules of all forms change.
   ============================================================================ */

"use strict"; // Unit 2 (ES5 strict mode): catches silly mistakes such as using an undeclared variable.

/* ############################################################################
   SECTION 1 : CONSTANTS, REGULAR EXPRESSIONS, HELPERS            (UNIT 2)
   ############################################################################ */

/* Unit 2 (2.11 object literal): keys used to save data in the browser.
   Change a value and old saved data will no longer be found (starts fresh). */
const STORAGE_KEYS = {
    cart: "bb_cart",
    orders: "bb_orders",
    reservations: "bb_reservations",
    feedback: "bb_feedback",
};

/* GST taken from the JSON (taxPercent: 5) -> 0.05.  Change it in data.js. */
const GST_RATE = CAFE_DATA.taxPercent / 100;

/* Unit 2 (2.12 Regular Expressions): patterns used by the forms.
   ^ start  $ end  \d digit  \w word character  {2,50} length  [] set  i = ignore case */
const PATTERNS = {
    name: /^[A-Za-z][A-Za-z .'-]{1,49}$/, // letters, spaces, . ' -  (2-50 chars)
    email: /^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[A-Za-z]{2,}$/, // name@domain.ext
    phone: /^[6-9]\d{9}$/, // Indian mobile: 10 digits starting 6-9
    coupon: /^[A-Z]{4}\d{2}$/i, // 4 letters + 2 digits, e.g. BREW10
};

/* Unit 2 (2.10 arrays): list of strings used by the "Did you know?" box. */
const COFFEE_FACTS = [
    "Espresso has less caffeine per serving than a full mug of filter coffee.",
    "Coffee beans are actually seeds of the coffee cherry.",
    "India's coffee is mostly grown in the shade in Karnataka, Kerala and Tamil Nadu.",
    "The word 'barista' is Italian for 'bartender'.",
    "Cold brew is steeped in cold water for 12 to 18 hours.",
    "Chikmagalur is often called the birthplace of coffee in India.",
];

/* ---- Unit 2 (2.9 Functions): the three ways to write a function ---- */

// 1) Function DECLARATION with a DEFAULT parameter (width = 2).  pad(5) -> "05"
function pad(number, width = 2) {
    return String(number).padStart(width, "0");
}

// 2) Function EXPRESSION stored in a const. Finds one menu item by its id. (returns undefined if missing)
const getMenuItem = function (id) {
    return CAFE_DATA.menu.find(function (item) {
        return item.id === id;
    });
};

// 3) ARROW function (ES6). Picks a random element of any array.
const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];

// Money text.  formatPrice(160) -> "₹160"   formatPrice(171.5) -> "₹171.50"
function formatPrice(amount) {
    const value = typeof amount === "number" ? amount : parseFloat(amount) || 0; // typeof check (Unit 2)
    return "₹" + (Number.isInteger(value) ? value : value.toFixed(2));
}

const round2 = (number) => Math.round(number * 100) / 100;

// "22:00" -> "10:00 PM"   (Unit 2: string split + ternary operator)
function to12Hour(time24) {
    const parts = time24.split(":");
    const hour = Number(parts[0]);
    const suffix = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return hour12 + ":" + parts[1] + " " + suffix;
}

// Today's date as "YYYY-MM-DD" in LOCAL time (the value format of <input type="date">).
function toDateInputValue(dateObject) {
    return (
        dateObject.getFullYear() +
        "-" +
        pad(dateObject.getMonth() + 1) +
        "-" +
        pad(dateObject.getDate())
    );
}

// Unit 2 (do...while): makes an id like "BB-4821" that is not already in use.
function makeId(prefix, usedIds) {
    let id;
    do {
        id = prefix + "-" + Math.floor(1000 + Math.random() * 9000);
    } while (usedIds.includes(id)); // repeat while the id already exists
    return id;
}

/* ############################################################################
   SECTION 2 : SAVE / LOAD DATA AS JSON TEXT IN THE BROWSER      (UNIT 5)
   localStorage can store ONLY text. So we convert objects/arrays to JSON text
   with JSON.stringify() and back with JSON.parse().
   ############################################################################ */

function saveJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value)); // object -> JSON text (serialize)
    } catch (error) {
        console.warn("Could not save data:", error.message); // e.g. storage disabled in private mode
    }
}

function loadJSON(key, fallback) {
    try {
        const text = localStorage.getItem(key); // JSON text (or null if nothing saved)
        return text === null ? fallback : JSON.parse(text); // JSON text -> object (parse)
    } catch (error) {
        return fallback; // broken/old data -> use the fallback
    }
}

/* ############################################################################
   SECTION 3 : OBJECTS - Cart (ES6 class) and Reservation (constructor function)
                                                                  (UNIT 2, 2.11)
   ############################################################################ */

/* ---- ES6 CLASS: the shopping cart.  "lines" is an array like [{id: 2, qty: 3}] ---- */
class Cart {
    constructor(saved) {
        const data = saved || {};
        // Keep only lines whose menu item still exists in the JSON (protects against old saved data)
        this.lines = (Array.isArray(data.lines) ? data.lines : []).filter(
            function (line) {
                return getMenuItem(line.id);
            },
        );
        this.coupon = data.coupon || null; // {code:"BREW10", percent:10} or null
        this.recent = Array.isArray(data.recent) ? data.recent : []; // names of the last 3 items added
    }

    add(id) {
        const line = this.lines.find(function (l) {
            return l.id === id;
        });
        if (line) {
            line.qty += 1;
        } else {
            this.lines.push({ id: id, qty: 1 });
        } // push = add at the end
        this.recent.unshift(getMenuItem(id).name); // unshift = add at the start
        if (this.recent.length > 3) {
            this.recent.pop();
        } // pop = remove from the end
        this.save();
    }

    changeQty(id, change) {
        const line = this.lines.find(function (l) {
            return l.id === id;
        });
        if (!line) {
            return;
        }
        line.qty += change;
        if (line.qty <= 0) {
            this.remove(id);
        } else {
            this.save();
        }
    }

    remove(id) {
        const index = this.lines.findIndex(function (l) {
            return l.id === id;
        });
        if (index !== -1) {
            this.lines.splice(index, 1);
        } // splice(index, 1) removes one element
        this.save();
    }

    clear() {
        this.lines = [];
        this.coupon = null;
        this.save();
    }

    // Total number of items (reduce adds all the quantities)
    count() {
        return this.lines.reduce(function (sum, l) {
            return sum + l.qty;
        }, 0);
    }

    // Lines + menu details, e.g. [{id, name, price, qty, amount}]  (map = transform every element)
    details() {
        return this.lines.map(function (l) {
            const item = getMenuItem(l.id);
            return {
                id: l.id,
                name: item.name,
                price: item.price,
                qty: l.qty,
                amount: item.price * l.qty,
            };
        });
    }

    subtotal() {
        return this.details().reduce(function (sum, l) {
            return sum + l.amount;
        }, 0);
    }
    discount() {
        return this.coupon ? (this.subtotal() * this.coupon.percent) / 100 : 0;
    }
    tax() {
        return (this.subtotal() - this.discount()) * GST_RATE;
    }
    total() {
        return this.subtotal() - this.discount() + this.tax();
    }

    // Checks a coupon code. Returns {ok: true/false, message: "..."}
    applyCoupon(rawCode) {
        const code = rawCode.trim().toUpperCase();
        if (!PATTERNS.coupon.test(code)) {
            // RegExp test()
            return {
                ok: false,
                message: "A coupon looks like ABCD10 (4 letters + 2 digits).",
            };
        }
        const percent = CAFE_DATA.coupons[code]; // bracket notation on a JSON object
        if (percent === undefined) {
            return {
                ok: false,
                message: "Sorry, " + code + " is not a valid coupon.",
            };
        }
        this.coupon = { code: code, percent: percent };
        this.save();
        return { ok: true, message: code + " applied: " + percent + "% off!" };
    }

    save() {
        saveJSON(STORAGE_KEYS.cart, {
            lines: this.lines,
            coupon: this.coupon,
            recent: this.recent,
        });
    }
}

// ONE cart object shared by the whole page (loaded from the JSON saved earlier).
const cart = new Cart(loadJSON(STORAGE_KEYS.cart, {}));

/* ---- CONSTRUCTOR FUNCTION (older style than a class): a table booking ----
   Usage:  const r = new Reservation({ name: "Asha", ... });                  */
function Reservation(fields) {
    const usedIds = loadJSON(STORAGE_KEYS.reservations, []).map(function (r) {
        return r.id;
    });
    this.id = makeId("RSV", usedIds);
    this.name = fields.name;
    this.email = fields.email;
    this.phone = fields.phone;
    this.date = fields.date; // "2026-12-05"
    this.time = fields.time; // "18:30"
    this.guests = Number(fields.guests);
    this.seating = fields.seating;
    this.extras = fields.extras; // array, e.g. ["High chair"]
    this.notes = fields.notes;
    this.createdAt = new Date().toISOString();
}
// Methods added to the prototype are shared by all Reservation objects.
Reservation.prototype.whenText = function () {
    const dayText = new Date(this.date + "T00:00:00").toLocaleDateString(
        "en-IN",
        { weekday: "short", day: "numeric", month: "short" },
    );
    return dayText + ", " + to12Hour(this.time);
};
Reservation.prototype.summary = function () {
    return (
        this.name +
        " - " +
        this.guests +
        (this.guests === 1 ? " guest" : " guests") +
        " - " +
        this.seating +
        " seating - " +
        this.whenText()
    );
};

/* ############################################################################
   SECTION 4 : SMALL DOM HELPERS                                  (UNIT 3)
   ############################################################################ */

const byId = (id) => document.getElementById(id); // shortcut for getElementById

// Creates ANY element in one line:  el("p", "text-muted", "Hello")  ->  <p class="text-muted">Hello</p>
function el(tagName, className, text) {
    const node = document.createElement(tagName); // 1) create the element
    if (className) {
        node.className = className;
    } // 2) set the CSS class
    if (text !== undefined) {
        node.appendChild(document.createTextNode(text));
    } // 3) add a text node (safe: no HTML is parsed)
    return node;
}

// Removes every child of an element (while loop + removeChild).
function clearElement(parent) {
    while (parent.firstChild) {
        parent.removeChild(parent.firstChild);
    }
}

// Unit 3 (inline HTML handler): called from  onclick="dismissBanner(this)"  in index.html
function dismissBanner(button) {
    const banner = button.parentNode; // parentNode = the element that contains the button
    banner.remove(); // remove() deletes an element from the page
}

/* ############################################################################
   SECTION 5 : FORM VALIDATION  (RegExp + HTML5 constraint validation API)
                                                                  (UNITS 2 & 3)
   validateField(field) checks ONE input and returns {valid, message}.
   validateWholeForm(form) checks all inputs of a form.
   jq.js calls validateField() when a field loses focus (blur).
   ############################################################################ */

// Checks that the chosen time is inside the café's opening hours for the chosen date (uses the JSON "hours").
function checkOpeningHours(dateText, timeText) {
    if (!dateText || !timeText) {
        return "";
    }
    const weekday = new Date(dateText + "T00:00:00").getDay(); // 0 = Sunday ... 6 = Saturday
    const hours = CAFE_DATA.cafe.hours.find(function (h) {
        return h.dayIndex === weekday;
    });
    if (hours && (timeText < hours.open || timeText >= hours.close)) {
        // "09:00" < "18:30" works for same-length strings
        return (
            "On " +
            hours.day +
            "s we are open " +
            to12Hour(hours.open) +
            " to " +
            to12Hour(hours.close) +
            "."
        );
    }
    return "";
}

// Checks the chosen files of the feedback form. Returns "" if OK, otherwise an error message.
function checkFiles(input) {
    const files = input.files;
    if (!files || files.length === 0) {
        return "";
    }
    if (files.length > 3) {
        return "Please choose at most 3 photos.";
    }
    for (const file of files) {
        // for...of loop over the FileList
        if (!/^image\//.test(file.type)) {
            return file.name + " is not an image.";
        }
        if (file.size > 2 * 1024 * 1024) {
            return file.name + " is bigger than 2 MB.";
        }
    }
    return "";
}

function validateField(field) {
    field.setCustomValidity(""); // 1) clear any older custom message
    let message = "";
    const value = field.value.trim();

    const state = field.validity; // HTML5 constraint validation: which rule failed?

    if (state.valueMissing) {
        // 2) The "required" attribute failed: show a friendly message for each kind of field
        if (field.type === "checkbox") {
            message = "Please tick this box to continue.";
        } else if (field.type === "radio") {
            message = "Please choose one option.";
        } else {
            message = "This field is required.";
        }
    } else if (state.rangeUnderflow || state.rangeOverflow) {
        // 3) min / max attribute failed
        message =
            field.type === "date"
                ? "Choose a date from today up to 60 days ahead."
                : "Enter a number between " +
                  field.min +
                  " and " +
                  field.max +
                  ".";
    } else if (value !== "") {
        // 4) Our own rules (regular expressions etc.), chosen by the field's name attribute
        if (field.minLength > 0 && value.length < field.minLength) {
            message =
                "Please write at least " + field.minLength + " characters.";
        } else {
            switch (field.name) {
                case "name":
                    if (!PATTERNS.name.test(value)) {
                        message = "Use letters only (2 to 50 characters).";
                    }
                    break;
                case "email":
                    if (!PATTERNS.email.test(value)) {
                        message =
                            "Email looks incorrect. Example: name@example.com";
                    }
                    break;
                case "phone":
                    if (!PATTERNS.phone.test(value)) {
                        message =
                            "Enter a 10-digit mobile number starting with 6-9.";
                    }
                    break;
                case "date":
                    if (value < toDateInputValue(new Date())) {
                        message = "Please choose today or a future date.";
                    }
                    break;
                case "time":
                    message = checkOpeningHours(
                        field.form.elements.namedItem("date").value,
                        value,
                    );
                    break;
                case "photos":
                    message = checkFiles(field);
                    break;
                default:
                    break; // other fields only need the HTML5 rules
            }
        }
        // 5) Anything the browser still rejects (e.g. a pattern="" mismatch) uses the browser's own text
        if (message === "" && !field.checkValidity()) {
            message = field.validationMessage;
        }
    }

    field.setCustomValidity(message); // "" = valid, any text = invalid (blocks form validity)
    return { valid: message === "", message: message };
}

// Validates every field of a form. Returns true only if ALL are valid.
function validateWholeForm(form) {
    let allValid = true;
    let firstInvalid = null;
    const skippedTypes = ["submit", "reset", "button"];

    for (const field of Array.from(form.elements)) {
        if (!field.name || skippedTypes.includes(field.type)) {
            continue;
        }
        const result = validateField(field);
        if (!result.valid) {
            allValid = false;
            if (!firstInvalid) {
                firstInvalid = field;
            }
            // Show OUR message in the red text under the field (if that element exists)
            const feedback = field.nextElementSibling;
            if (
                feedback &&
                feedback.classList.contains("invalid-feedback") &&
                field.type !== "checkbox"
            ) {
                feedback.textContent = result.message;
            }
        }
    }
    form.classList.add("was-validated"); // Bootstrap: shows green/red borders (see style.css BLOCK 9)
    if (firstInvalid) {
        firstInvalid.focus();
    }
    return allValid;
}

/* ############################################################################
   SECTION 6 : FEATURES FOR EVERY PAGE                            (UNIT 3)
   ############################################################################ */

/* ---- Warn the developer if jQuery is missing (Unit 2: typeof) ---- */
function checkJQuery() {
    if (typeof window.jQuery === "undefined") {
        const warning = el(
            "div",
            "alert alert-danger text-center rounded-0 m-0",
            "jQuery was not found. Put the real jQuery file at JS/jquery.js (see README.txt).",
        );
        document.body.insertBefore(warning, document.body.firstChild); // insertBefore = add before an existing child
    }
}

/* ---- Highlight the navbar link of the current page ---- */
function setActiveNavLink() {
    const currentPage =
        window.location.pathname.split("/").pop() || "index.html";
    const links = document.getElementsByClassName("nav-link"); // live HTMLCollection
    for (let i = 0; i < links.length; i++) {
        // classic for loop
        const target = links[i].getAttribute("href").split("?")[0]; // "menu.html?cart=open" -> "menu.html"
        const isCartLink = links[i].querySelector(".cart-badge") !== null;
        if (target === currentPage && !isCartLink) {
            links[i].classList.add("active");
            links[i].setAttribute("aria-current", "page");
        }
    }
}

/* ---- Footer year (Date object) ---- */
function fillYear() {
    const yearSpan = byId("year");
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }
}

/* ---- The number on the Cart link + the browser tab title ---- */
const baseTitle = document.title;
function updateCartBadge() {
    const badge = byId("cartBadge");
    const count = cart.count();
    if (badge) {
        badge.textContent = count;
    }
    document.title = (count > 0 ? "(" + count + ") " : "") + baseTitle; // document.title property
}

/* ---- Click counter in the footer ----
   Unit 3 (event capturing): the 3rd argument "true" makes this listener run in the
   CAPTURING phase - on the way DOWN to the clicked element - so it counts EVERY click,
   even clicks on buttons whose own handler calls event.stopPropagation(). */
let clickTotal = 0;
function countClick(event) {
    clickTotal++;
    const output = byId("clickCount");
    if (output) {
        output.textContent = clickTotal;
        // event object properties: clientX / clientY = mouse position in the window
        output.setAttribute(
            "title",
            "Last click at X: " + event.clientX + ", Y: " + event.clientY,
        );
    }
}
document.addEventListener("click", countClick, true);

/* ---- Bootstrap breakpoint name in the footer (xs, sm, md, lg, xl, xxl) ---- */
function getBreakpointName(width) {
    if (width < 576) {
        return "xs";
    } else if (width < 768) {
        return "sm";
    } else if (width < 992) {
        return "md";
    } else if (width < 1200) {
        return "lg";
    } else if (width < 1400) {
        return "xl";
    }
    return "xxl";
}
function showScreenSize() {
    const output = byId("screenSize");
    if (output) {
        output.textContent =
            getBreakpointName(window.innerWidth) +
            " (" +
            window.innerWidth +
            "px)";
    }
}

/* ---- Keyboard shortcut: press "/" to jump to the menu search box ---- */
document.addEventListener("keydown", function (event) {
    const searchBox = byId("menuSearch");
    const isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName); // RegExp on the tag name
    if (event.key === "/" && searchBox && !isTyping) {
        event.preventDefault(); // do not type "/" into the box
        searchBox.focus();
    }
});

/* ---- After any cart change: save (done in Cart), refresh the UI, tell jq.js ----
   Unit 3 (custom events): new CustomEvent() + dispatchEvent() create our own event. */
function afterCartChange(action, itemName) {
    updateCartBadge();
    renderCart();
    document.dispatchEvent(
        new CustomEvent("cart:changed", {
            detail: {
                action: action,
                name: itemName || "",
                count: cart.count(),
            },
        }),
    );
}
function addToCart(id) {
    cart.add(id);
    afterCartChange("add", getMenuItem(id).name);
}

/* ---- Developer helper: prints facts about the page to the browser console (F12) ----
   Shows document properties and DOM navigation (Unit 3). Safe to delete. */
function inspectDOM(node, depth, maxDepth) {
    for (const child of node.childNodes) {
        // childNodes = ALL nodes (elements, text, comments)
        if (child.nodeType === 1) {
            // 1 = ELEMENT_NODE
            console.log(
                "  ".repeat(depth) +
                    "<" +
                    child.nodeName.toLowerCase() +
                    ">" +
                    (child.id ? " #" + child.id : ""),
            );
            if (depth < maxDepth) {
                inspectDOM(child, depth + 1, maxDepth);
            }
        }
    }
}
function pageAudit() {
    console.group("Page audit - " + document.title);
    console.log("URL:", document.URL, "| ready state:", document.readyState);
    console.log(
        "Images:",
        document.images.length,
        "| Links:",
        document.links.length,
        "| Forms:",
        document.forms.length,
        "| Scripts:",
        document.scripts.length,
    );
    for (const image of document.getElementsByTagName("img")) {
        // accessibility check: every image needs alt text
        if (!image.hasAttribute("alt")) {
            console.warn("Image without alt text:", image.getAttribute("src"));
        }
    }
    const first = document.body.firstChild; // navigation properties
    console.log(
        "body.firstChild ->",
        first.nodeName,
        "| nodeType:",
        first.nodeType,
        "| nodeValue:",
        JSON.stringify(first.nodeValue),
    );
    console.log("Page tree (2 levels):");
    inspectDOM(document.body, 1, 2);
    console.groupEnd();
}

/* ############################################################################
   SECTION 7 : HOME PAGE FEATURES                       (index.html, UNIT 2 & 3)
   ############################################################################ */

/* ---- "Good morning" + Open / Closed pill ---- */
function getGreeting(hour) {
    if (hour < 12) {
        return "Good morning";
    } else if (hour < 17) {
        return "Good afternoon";
    }
    return "Good evening";
}

// Decides if the café is open right now, using the JSON opening hours.
function getOpenStatus(now) {
    const hours = CAFE_DATA.cafe.hours;
    const today = hours.find(function (h) {
        return h.dayIndex === now.getDay();
    });
    const nowText = pad(now.getHours()) + ":" + pad(now.getMinutes());
    if (today && nowText >= today.open && nowText < today.close) {
        return {
            isOpen: true,
            text: "Open now · closes at " + to12Hour(today.close),
        };
    }
    if (today && nowText < today.open) {
        return {
            isOpen: false,
            text: "Closed now · opens today at " + to12Hour(today.open),
        };
    }
    const tomorrow = hours.find(function (h) {
        return h.dayIndex === (now.getDay() + 1) % 7;
    });
    return {
        isOpen: false,
        text: "Closed now · opens tomorrow at " + to12Hour(tomorrow.open),
    };
}

function showGreetingAndStatus() {
    const now = new Date();
    let dayNote;
    switch (
        now.getDay() // switch statement (Unit 2)
    ) {
        case 0:
        case 6:
            dayNote = "weekend brunch is on!";
            break;
        case 5:
            dayNote = "happy Friday!";
            break;
        default:
            dayNote = "perfect time for a coffee break.";
            break;
    }
    const greeting = byId("greeting");
    if (greeting) {
        greeting.textContent = getGreeting(now.getHours()) + ", " + dayNote;
    }

    const pill = byId("openStatus");
    const status = getOpenStatus(now);
    if (pill) {
        pill.textContent = status.text;
        pill.classList.toggle("open", status.isOpen); // classList.toggle(name, true/false)
        pill.classList.toggle("closed", !status.isOpen);
    }
}

/* ---- Opening-hours table rows from JSON ---- */
function renderHours() {
    const body = byId("hoursBody");
    if (!body) {
        return;
    }
    const todayIndex = new Date().getDay();
    CAFE_DATA.cafe.hours.forEach(function (entry) {
        const row = document.createElement("tr");
        if (entry.dayIndex === todayIndex) {
            row.className = "today";
        }
        const dayCell = el("th", "", entry.day);
        dayCell.setAttribute("scope", "row");
        row.appendChild(dayCell);
        row.appendChild(el("td", "", to12Hour(entry.open)));
        row.appendChild(el("td", "", to12Hour(entry.close)));
        body.appendChild(row);
    });
}

/* ---- Animated counters (setInterval) ----
   Waits until the band is visible (scroll event), then counts up from 0. */
function runCounters(counters) {
    for (const counter of counters) {
        const target = Number(counter.dataset.target); // data-target="25000" -> 25000
        const step = Math.max(1, Math.ceil(target / 60)); // 60 steps in total
        let current = 0;
        const timerId = setInterval(function () {
            current += step;
            if (current >= target) {
                current = target;
                clearInterval(timerId); // stop the timer
            }
            counter.textContent = current.toLocaleString("en-IN");
        }, 25); // runs every 25 milliseconds
    }
}
function initCounters() {
    const band = byId("statsBand");
    if (!band) {
        return;
    }
    const counters = band.getElementsByClassName("counter");
    for (const counter of counters) {
        // numbers that come from the JSON
        if (counter.dataset.source === "menu") {
            counter.dataset.target = CAFE_DATA.menu.length;
        }
        if (counter.dataset.source === "years") {
            counter.dataset.target =
                new Date().getFullYear() - CAFE_DATA.cafe.established;
        }
    }
    let started = false;
    function checkScroll() {
        const top = band.getBoundingClientRect().top; // distance from the top of the window
        if (!started && top < window.innerHeight - 60) {
            started = true;
            window.removeEventListener("scroll", checkScroll); // we only need it once
            runCounters(counters);
        }
    }
    window.addEventListener("scroll", checkScroll);
    checkScroll(); // in case the band is already visible
}

/* ---- "Did you know?" random fact (while loop avoids showing the same fact twice) ---- */
let lastFactIndex = -1;
function showRandomFact() {
    let index = lastFactIndex;
    while (index === lastFactIndex) {
        index = Math.floor(Math.random() * COFFEE_FACTS.length);
    }
    lastFactIndex = index;
    byId("factText").textContent = COFFEE_FACTS[index];
}

/* ---- "Find your perfect order" quiz: filters the JSON menu by tag ---- */
function initMoodQuiz() {
    const form = byId("moodForm");
    const result = byId("moodResult");
    if (!form) {
        return;
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault(); // stay on the page (no reload)
        const mood = form.elements.namedItem("mood").value; // value of the checked radio button
        const vegOnly = form.elements.namedItem("veg").checked; // true / false
        let matches = CAFE_DATA.menu.filter(function (item) {
            return item.tags.includes(mood);
        });
        if (vegOnly) {
            matches = matches.filter(function (item) {
                return item.veg;
            });
        }

        clearElement(result);
        if (matches.length === 0) {
            result.appendChild(
                el("p", "mb-0", "No match for that mood - try another one!"),
            );
            return;
        }
        const pick = randomFrom(matches);

        // Build:  <div class="row"> <figure> image </figure>  + text </div>
        const row = el("div", "row g-3 align-items-center");
        const imageCol = el("div", "col-sm-5");
        const figure = el("figure", "m-0");
        const img = el("img", "img-fluid rounded");
        img.setAttribute("src", "images/" + pick.image);
        img.setAttribute("alt", pick.name);
        img.setAttribute("width", "400");
        img.setAttribute("height", "300");
        figure.appendChild(img);
        figure.appendChild(el("figcaption", "", pick.category));
        imageCol.appendChild(figure);

        const textCol = el("div", "col-sm-7");
        textCol.appendChild(
            el("h3", "h4", pick.name + " - " + formatPrice(pick.price)),
        );
        textCol.appendChild(el("p", "", pick.description));
        const link = el("a", "btn btn-brew btn-sm", "Find it on the menu");
        link.setAttribute(
            "href",
            "menu.html?q=" + encodeURIComponent(pick.name),
        );
        textCol.appendChild(link);

        row.appendChild(imageCol);
        row.appendChild(textCol);
        result.appendChild(row);
    });
}

function initHomePage() {
    byId("foundedYear").textContent = CAFE_DATA.cafe.established;
    showGreetingAndStatus();
    renderHours();
    initCounters();
    initMoodQuiz();
    byId("factBtn").addEventListener("click", showRandomFact); // handler style 3: addEventListener
}

/* ############################################################################
   SECTION 8 : MENU PAGE FEATURES                       (menu.html, UNIT 2 & 3)
   ############################################################################ */

// Sorts a COPY of the menu (slice() copies, so the original order is kept).
function sortItems(items, mode) {
    const copy = items.slice();
    switch (mode) {
        case "price-asc":
            copy.sort(function (a, b) {
                return a.price - b.price;
            });
            break;
        case "price-desc":
            copy.sort(function (a, b) {
                return b.price - a.price;
            });
            break;
        case "name":
            copy.sort(function (a, b) {
                return a.name.localeCompare(b.name);
            });
            break;
        default:
            break; // "default" = order from the JSON
    }
    return copy;
}

/* ---- Builds ONE menu card.  Every menu card on the site comes from this function. ----
   Structure created:
     <div class="col menu-col">
       <article class="card menu-item" data-...>
         <figure> <img> <figcaption> </figure>
         <div class="card-body"> title + price, description, hidden details, button </div>
   data-* attributes are read by jq.js to filter the cards. */
function buildMenuCard(item) {
    const col = el("div", "col-sm-6 col-xl-4 menu-col fade-up");
    const card = el("article", "card menu-item h-100");
    card.dataset.id = item.id;
    card.dataset.category = item.category;
    card.dataset.name = item.name.toLowerCase();
    card.dataset.veg = item.veg;
    card.dataset.tags = item.tags.join(" "); // join: array -> "bestseller sweet"
    card.dataset.desc = item.description.toLowerCase();

    const figure = el("figure", "item-figure m-0");
    const img = el("img", "card-img-top item-img");
    img.setAttribute("src", "images/" + item.image);
    img.setAttribute("alt", item.name + " - " + item.description);
    img.setAttribute("width", "400");
    img.setAttribute("height", "300");
    img.setAttribute("loading", "lazy");
    // If an image file is missing, show the logo instead (once: true = run only one time)
    img.addEventListener(
        "error",
        function () {
            this.setAttribute("src", "images/logo.svg");
        },
        { once: true },
    );
    figure.appendChild(img);
    figure.appendChild(
        el(
            "figcaption",
            "item-caption",
            item.category + " · " + (item.veg ? "Veg" : "Non-veg"),
        ),
    );

    const body = el("div", "card-body d-flex flex-column");
    const head = el(
        "div",
        "d-flex justify-content-between align-items-start gap-2",
    );
    const title = el("h3", "h5 card-title mb-1");
    const dot = el("span", "diet-dot" + (item.veg ? "" : " nonveg"));
    dot.setAttribute("title", item.veg ? "Vegetarian" : "Non-vegetarian");
    title.appendChild(dot);
    title.appendChild(document.createTextNode(item.name));
    head.appendChild(title);
    head.appendChild(el("span", "price", formatPrice(item.price)));

    const description = el(
        "p",
        "card-text small flex-grow-1 mb-1",
        item.description,
    );
    const details = el(
        "div",
        "item-details",
        "Tags: " + item.tags.join(", ") + " · Freshly made, serves 1",
    );

    const button = el(
        "button",
        "btn btn-brew btn-sm w-100 mt-2",
        "Add to order",
    );
    button.setAttribute("type", "button");
    button.dataset.add = item.id;

    /* Unit 3 (event bubbling): a click on the BUTTON would bubble up to the CARD and
     also open its details. event.stopPropagation() stops that. */
    button.addEventListener("click", function (event) {
        event.stopPropagation();
        addToCart(item.id);
    });
    // Clicking anywhere else on the card opens / closes the extra details
    card.addEventListener("click", function () {
        this.classList.toggle("expanded"); // "this" = the card
    });

    body.appendChild(head);
    body.appendChild(description);
    body.appendChild(details);
    body.appendChild(button);
    card.appendChild(figure);
    card.appendChild(body);
    col.appendChild(card);
    return col;
}

/* ---- Draws all cards, then tells jq.js to apply the filters ---- */
function renderMenu(items) {
    const grid = byId("menuGrid");
    clearElement(grid);
    for (const item of items) {
        // for...of loop
        grid.appendChild(buildMenuCard(item));
    }
    /* Unit 3 - HTMLCollection vs NodeList:
     getElementsByClassName() is LIVE (updates by itself), querySelectorAll() is STATIC. */
    const liveCards = document.getElementsByClassName("menu-item");
    const staticCards = document.querySelectorAll(".menu-item");
    console.log(
        "Menu cards drawn -> live:",
        liveCards.length,
        "| static:",
        staticCards.length,
    );
    document.dispatchEvent(
        new CustomEvent("menu:rendered", { detail: { count: items.length } }),
    );
}

/* ---- Category buttons: All (12), Coffee (4) ... jq.js handles their clicks ---- */
function buildCategoryChips() {
    const holder = byId("categoryChips");
    const names = ["All"].concat(CAFE_DATA.categories);
    names.forEach(function (name, index) {
        const count =
            index === 0
                ? CAFE_DATA.menu.length
                : CAFE_DATA.menu.filter(function (item) {
                      return item.category === name;
                  }).length;
        const chip = el(
            "button",
            "btn btn-brew-outline filter-btn" + (index === 0 ? " active" : ""),
            name + " (" + count + ")",
        );
        chip.setAttribute("type", "button");
        chip.setAttribute("data-category", index === 0 ? "all" : name);
        holder.appendChild(chip);
    });
}

/* ---- CART PANEL (offcanvas) ---- */
function buildQtyButton(action, label, ariaLabel) {
    const button = el(
        "button",
        "btn btn-sm btn-outline-secondary qty-btn",
        label,
    );
    button.setAttribute("type", "button");
    button.setAttribute("data-action", action); // read by the delegated click handler
    button.setAttribute("aria-label", ariaLabel);
    return button;
}
function buildCartRow(line) {
    const row = document.createElement("tr");
    row.dataset.id = line.id;
    row.appendChild(el("td", "", line.name));

    const qtyCell = document.createElement("td");
    qtyCell.appendChild(buildQtyButton("dec", "−", "Decrease " + line.name));
    qtyCell.appendChild(el("span", "mx-2", String(line.qty)));
    qtyCell.appendChild(buildQtyButton("inc", "+", "Increase " + line.name));
    row.appendChild(qtyCell);

    row.appendChild(el("td", "text-end", formatPrice(line.amount)));

    const removeCell = document.createElement("td");
    const removeButton = el(
        "button",
        "btn btn-sm btn-outline-danger qty-btn",
        "✕",
    );
    removeButton.setAttribute("type", "button");
    removeButton.setAttribute("data-action", "remove");
    removeButton.setAttribute("aria-label", "Remove " + line.name);
    removeCell.appendChild(removeButton);
    row.appendChild(removeCell);
    return row;
}

// Redraws the cart table and the small "Your Order" box. Does nothing on pages without a cart.
function renderCart() {
    const body = byId("cartBody");
    if (!body) {
        return;
    }
    const lines = cart.details();

    clearElement(body);
    lines.forEach(function (line) {
        body.appendChild(buildCartRow(line));
    });

    // Show the table or the "empty" message (changing CSS from JavaScript: element.style)
    byId("cartEmpty").style.display = lines.length === 0 ? "block" : "none";
    byId("cartContent").style.display = lines.length === 0 ? "none" : "block";

    byId("cartSubtotal").textContent = formatPrice(round2(cart.subtotal()));
    byId("cartDiscount").textContent =
        "- " +
        formatPrice(round2(cart.discount())) +
        (cart.coupon ? " (" + cart.coupon.code + ")" : "");
    byId("cartGst").textContent = formatPrice(round2(cart.tax()));
    byId("cartTotal").textContent = formatPrice(round2(cart.total()));

    byId("miniCount").textContent = cart.count();
    byId("miniTotal").textContent = formatPrice(round2(cart.total()));
    byId("recentList").textContent =
        cart.count() > 0 && cart.recent.length > 0
            ? "Recently added: " + cart.recent.join(", ")
            : "Nothing added yet.";
}

/* ---- Receipt pop-up (Unit 5): JSON text -> object -> table ---- */
function showReceipt(jsonText) {
    const order = JSON.parse(jsonText); // parse the JSON text back into an object
    byId("receiptSummary").textContent =
        "Order " +
        order.orderId +
        " · " +
        new Date(order.placedAt).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    const body = byId("receiptBody");
    clearElement(body);
    order.items.forEach(function (item) {
        // array of objects -> table rows
        const row = document.createElement("tr");
        row.appendChild(el("td", "", item.name));
        row.appendChild(el("td", "", String(item.qty)));
        row.appendChild(
            el("td", "text-end", formatPrice(item.price * item.qty)),
        );
        body.appendChild(row);
    });
    for (const key in order.totals) {
        // for...in loop over the keys of an object
        const row = document.createElement("tr");
        const labels = {
            subtotal: "Subtotal",
            discount: "Discount",
            gst: "GST",
            total: "Total",
        };
        const label = el("th", "", labels[key] || key);
        label.setAttribute("colspan", "2");
        row.appendChild(label);
        row.appendChild(
            el("td", "text-end fw-bold", formatPrice(order.totals[key])),
        );
        body.appendChild(row);
    }
    byId("receiptJson").textContent = jsonText;

    const panel = byId("cartPanel");
    if (typeof bootstrap !== "undefined") {
        // "bootstrap" comes from bootstrap.bundle.min.js
        const open = bootstrap.Offcanvas.getInstance(panel);
        if (open) {
            open.hide();
        }
        bootstrap.Modal.getOrCreateInstance(byId("receiptModal")).show();
    }
}

function placeOrder() {
    if (cart.count() === 0) {
        return;
    }
    const history = loadJSON(STORAGE_KEYS.orders, []);
    const order = {
        // an object that will become JSON
        orderId: makeId(
            "BB",
            history.map(function (o) {
                return o.orderId;
            }),
        ),
        placedAt: new Date().toISOString(),
        items: cart.details().map(function (line) {
            return { name: line.name, qty: line.qty, price: line.price };
        }),
        coupon: cart.coupon ? cart.coupon.code : null, // null is a valid JSON value
        totals: {
            subtotal: round2(cart.subtotal()),
            discount: round2(cart.discount()),
            gst: round2(cart.tax()),
            total: round2(cart.total()),
        },
    };
    const jsonText = JSON.stringify(order, null, 2); // object -> pretty JSON text (2 = indent spaces)
    history.push(order);
    saveJSON(STORAGE_KEYS.orders, history);
    showReceipt(jsonText);
    cart.clear();
    afterCartChange("order");
}

function initCartUI() {
    renderCart();

    /* Unit 3 (EVENT DELEGATION): ONE listener on the table body handles clicks of all
     + / - / ✕ buttons, even rows created later. event.target tells us which was clicked. */
    byId("cartBody").addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");
        if (!button) {
            return;
        } // click was not on a button
        const id = Number(button.closest("tr").dataset.id);
        switch (button.dataset.action) {
            case "inc":
                cart.changeQty(id, +1);
                break;
            case "dec":
                cart.changeQty(id, -1);
                break;
            case "remove":
                cart.remove(id);
                break;
        }
        afterCartChange("update");
    });

    byId("couponForm").addEventListener("submit", function (event) {
        event.preventDefault();
        const result = cart.applyCoupon(byId("couponInput").value);
        const message = byId("couponMsg");
        message.textContent = result.message;
        message.className =
            "small " + (result.ok ? "text-success" : "text-danger");
        if (result.ok) {
            afterCartChange("coupon");
        }
    });

    byId("clearCartBtn").addEventListener("click", function () {
        cart.clear();
        afterCartChange("clear");
    });
    byId("placeOrderBtn").addEventListener("click", placeOrder);
}

function initMenuPage() {
    buildCategoryChips();

    // URL like menu.html?q=latte&veg=yes  (sent by the GET forms). URLSearchParams reads it.
    const params = new URLSearchParams(window.location.search);
    const searchBox = byId("menuSearch");
    const sortSelect = byId("sortSelect");
    if (params.get("q")) {
        searchBox.value = params.get("q");
    }
    if (params.get("veg") === "yes") {
        byId("vegOnly").checked = true;
    }
    if (params.get("sort")) {
        sortSelect.value = params.get("sort");
    }

    renderMenu(sortItems(CAFE_DATA.menu, sortSelect.value));

    // Changing the sort option re-creates the cards in the new order
    sortSelect.addEventListener("change", function () {
        renderMenu(sortItems(CAFE_DATA.menu, this.value));
    });

    initCartUI();

    // Unit 3 (handler style 2 = DOM property). Only ONE function can be stored in onclick.
    byId("printBtn").onclick = function () {
        window.print();
    };

    // menu.html?cart=open (from the navbar Cart link) opens the cart panel straight away
    if (params.get("cart") === "open" && typeof bootstrap !== "undefined") {
        bootstrap.Offcanvas.getOrCreateInstance(byId("cartPanel")).show();
    }
}

/* ############################################################################
   SECTION 9 : CONTACT PAGE FEATURES                  (contact.html, UNIT 2 & 3)
   ############################################################################ */

// Creates the <option> list for the time <select> with a for loop (every 30 minutes).
function buildTimeSlots(select) {
    for (let minutes = 9 * 60; minutes <= 21 * 60 + 30; minutes += 30) {
        const value = pad(Math.floor(minutes / 60)) + ":" + pad(minutes % 60); // "18:30"
        const option = el("option", "", to12Hour(value)); // "6:30 PM"
        option.value = value;
        select.appendChild(option);
    }
}

// Adds ONE booking row to the "My Reservations" table. newest = true -> row goes to the TOP.
function addReservationRow(reservation, newest) {
    const body = byId("reservationBody");
    const row = document.createElement("tr");
    row.dataset.id = reservation.id;
    row.appendChild(el("td", "", reservation.id));
    row.appendChild(el("td", "", reservation.name));
    const when = new Reservation({
        name: "",
        date: reservation.date,
        time: reservation.time,
        guests: 1,
    }); // reuse the prototype method
    row.appendChild(el("td", "", when.whenText()));
    row.appendChild(el("td", "", String(reservation.guests)));
    const cell = document.createElement("td");
    const cancel = el("button", "btn btn-sm btn-outline-danger", "Cancel");
    cancel.setAttribute("type", "button");
    cancel.setAttribute("data-action", "cancel");
    cell.appendChild(cancel);
    row.appendChild(cell);

    if (newest && body.firstChild) {
        body.insertBefore(row, body.firstChild); // insertBefore(newNode, existingNode)
    } else {
        body.appendChild(row);
    }
}

function updateNoReservationsMessage() {
    byId("noReservations").style.display =
        byId("reservationBody").children.length === 0 ? "block" : "none";
}

function initReservationForm() {
    const form = byId("reserveForm");
    const dateInput = byId("rDate");
    const timeSelect = byId("rTime");
    const notes = byId("rNotes");
    const phone = byId("rPhone");

    buildTimeSlots(timeSelect);

    // Date limits: today ... today + 60 days (setAttribute changes HTML attributes from JS)
    const today = new Date();
    const lastDay = new Date();
    lastDay.setDate(today.getDate() + 60);
    dateInput.setAttribute("min", toDateInputValue(today));
    dateInput.setAttribute("max", toDateInputValue(lastDay));

    // Phone: remove everything that is not a digit while typing (RegExp replace)
    phone.addEventListener("input", function () {
        this.value = this.value.replace(/\D/g, "").slice(0, 10);
    });

    // Notes: live word + character counter (input event fires on every key press)
    notes.addEventListener("input", function () {
        const text = this.value.trim();
        const words = text === "" ? 0 : text.split(/\s+/).length; // split on any run of spaces
        byId("notesCounter").textContent =
            words +
            (words === 1 ? " word" : " words") +
            " · " +
            (this.maxLength - this.value.length) +
            " characters left";
    });

    // Changing the date can make the chosen time invalid (e.g. Sunday closes earlier)
    dateInput.addEventListener("change", function () {
        if (timeSelect.value) {
            validateField(timeSelect);
        }
    });

    // "Fill sample data" button (input type="button")
    byId("fillDemo").addEventListener("click", function () {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        form.elements.namedItem("name").value = "Asha Kulkarni";
        form.elements.namedItem("email").value = "asha@example.com";
        form.elements.namedItem("phone").value = "9876543210";
        dateInput.value = toDateInputValue(tomorrow);
        timeSelect.value = "18:00";
        form.elements.namedItem("guests").value = 4;
        byId("rTerms").checked = true;
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault(); // a static site has no server to receive the form
        if (!validateWholeForm(form)) {
            return;
        }

        const extras = Array.from(
            form.querySelectorAll('input[name="extras"]:checked'),
        ).map(function (box) {
            return box.value;
        });
        const reservation = new Reservation({
            // "new" + constructor function
            name: form.elements.namedItem("name").value.trim(),
            email: form.elements.namedItem("email").value.trim(),
            phone: form.elements.namedItem("phone").value,
            date: dateInput.value,
            time: timeSelect.value,
            guests: form.elements.namedItem("guests").value,
            seating: form.elements.namedItem("seating").value,
            extras: extras,
            notes: notes.value.trim(),
        });

        const saved = loadJSON(STORAGE_KEYS.reservations, []);
        saved.push(reservation);
        saveJSON(STORAGE_KEYS.reservations, saved);
        addReservationRow(reservation, true);
        updateNoReservationsMessage();

        // Clear the form FIRST (form.reset() fires a "reset" event that hides the confirmation box,
        // so we must do it before we show the box). The values are already stored in "reservation".
        form.reset();
        form.classList.remove("was-validated");
        for (const field of form.querySelectorAll(".is-valid, .is-invalid")) {
            // clear jq.js colours
            field.classList.remove("is-valid", "is-invalid");
        }
        byId("notesCounter").textContent = "0 words · 200 characters left";

        // Confirmation box (textContent keeps what the user typed SAFE - no HTML is run)
        const box = byId("reserveResult");
        clearElement(box);
        box.appendChild(el("h3", "h5 text-success", "Table reserved! ✅"));
        box.appendChild(el("p", "mb-2", reservation.summary()));
        box.appendChild(
            el(
                "p",
                "small text-muted mb-1",
                "Saved as JSON (a real website would send this text to its server):",
            ),
        );
        const pre = el("pre", "bg-dark text-light p-3 rounded small mb-0");
        pre.textContent = JSON.stringify(reservation, null, 2);
        box.appendChild(pre);
        box.style.display = "block";
        if (typeof box.scrollIntoView === "function") {
            box.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    });

    // Reset button should also hide the old confirmation and colours
    form.addEventListener("reset", function () {
        form.classList.remove("was-validated");
        byId("reserveResult").style.display = "none";
    });

    // Saved bookings: build rows + DELEGATED click handler for the Cancel buttons
    const body = byId("reservationBody");
    loadJSON(STORAGE_KEYS.reservations, []).forEach(function (reservation) {
        addReservationRow(reservation, false);
    });
    updateNoReservationsMessage();
    body.addEventListener("click", function (event) {
        const button = event.target.closest('button[data-action="cancel"]');
        if (!button) {
            return;
        }
        const row = button.parentNode.parentNode; // button -> <td> -> <tr>  (DOM navigation)
        const remaining = loadJSON(STORAGE_KEYS.reservations, []).filter(
            function (r) {
                return r.id !== row.dataset.id;
            },
        );
        saveJSON(STORAGE_KEYS.reservations, remaining);
        row.remove();
        updateNoReservationsMessage();
    });
}

function initFeedbackForm() {
    const form = byId("feedbackForm");
    const fileInput = byId("fPhotos");
    const fileList = byId("fileList");

    // Show the names of the chosen files (change event)
    fileInput.addEventListener("change", function () {
        clearElement(fileList);
        for (const file of this.files) {
            fileList.appendChild(
                el(
                    "li",
                    "",
                    file.name + " (" + Math.round(file.size / 1024) + " KB)",
                ),
            );
        }
        const result = validateField(this);
        this.classList.toggle("is-invalid", !result.valid);
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!validateWholeForm(form)) {
            return;
        }

        const entry = {
            name: form.elements.namedItem("name").value.trim(),
            rating: Number(form.elements.namedItem("rating").value),
            comment: form.elements.namedItem("comment").value.trim(),
            photos: Array.from(fileInput.files).map(function (file) {
                return file.name;
            }),
        };
        const all = loadJSON(STORAGE_KEYS.feedback, []);
        all.push(entry);
        saveJSON(STORAGE_KEYS.feedback, all);

        // replaceChild(newNode, oldNode): swap the whole form with a thank-you message
        const thanks = el("div", "form-panel text-center");
        thanks.appendChild(
            el("h3", "h4 text-success", "Thank you, " + entry.name + "!"),
        );
        thanks.appendChild(
            el(
                "p",
                "mb-0",
                "You rated us " +
                    "★".repeat(entry.rating) +
                    ". We read every comment.",
            ),
        );
        form.parentNode.replaceChild(thanks, form);
    });
}

function initContactPage() {
    initReservationForm();
    initFeedbackForm();
}

/* ############################################################################
   SECTION 10 : START-UP
   "DOMContentLoaded" fires when the HTML has been read. We then run only the code
   needed for the current page (found from <body data-page="...">).
   ############################################################################ */
document.addEventListener("DOMContentLoaded", function () {
    checkJQuery();
    setActiveNavLink();
    fillYear();
    updateCartBadge();
    showScreenSize();
    window.addEventListener("resize", showScreenSize); // window event (Unit 3)

    switch (document.body.dataset.page) {
        case "home":
            initHomePage();
            break;
        case "menu":
            initMenuPage();
            break;
        case "contact":
            initContactPage();
            break;
        default:
            console.warn("Unknown page - no page script started.");
    }
    pageAudit();
});

// "load" fires later, when images and styles are also finished
window.addEventListener("load", function () {
    console.log(
        "Page fully loaded. Open the Console (F12) to see the page audit above.",
    );
});

/* Share a few things with jq.js (a different file). */
window.CafeApp = {
    PATTERNS: PATTERNS,
    validateField: validateField,
    formatPrice: formatPrice,
};

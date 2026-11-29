/* ============================================================================
   FILE   : JS/jq.js
   UNIT   : Unit 4 (jQuery)  -- the WHOLE file uses Unit 4 only.
   PURPOSE: Visual effects and quick interactions written with jQuery:
            menu filters, toast messages, slide / fade effects, AJAX text loading,
            field validation when you leave a box, newsletter form, FAQ buttons.
   NEEDS  : JS/jquery.js (the real jQuery library) loaded BEFORE this file.
            app.js is loaded before this file too (we use CafeApp from it).

   FILE MAP:
     PART 1  Events from app.js (menu drawn / cart changed)     -> on(), toast, animate
     PART 2  Menu page: search, category buttons, veg filter     -> selectors, each(), show/hide/fade
     PART 3  Menu cards: tooltip, double-click heart, ribbons    -> event.pageX, dblclick, off(), prepend()
     PART 4  Forms: blur / focus validation, newsletter          -> val(), text(), next(), parent()
     PART 5  Home page: AJAX, slide effects, one(), testimonials -> load(), $.get(), slideToggle()
     PART 6  Contact page: FAQ open/close all                    -> attr(), removeAttr()
     PART 7  Every page: navbar, back-to-top, links, debug outline-> css(), animate(), $("*")
     PART 8  Document ready                                      -> $(document).ready()

   NOTES FOR YOUR VIVA / REPORT (Unit 4.7):
     * The syllabus lists bind(), die(), live(), error(). They are OLD:
       live()/die() were removed in jQuery 1.9, bind() is deprecated, and
       error() was removed in 3.0. Modern code uses  on()  and  off()  instead,
       so this file uses on() / off() / one() everywhere.
     * jQuery's  $  can clash with other libraries. Calling  $.noConflict()  frees it.
       Here the whole file is wrapped in  (function ($) { ... })(window.jQuery);
       so  $  always means jQuery inside this file.
   ============================================================================ */

(function ($) {
    "use strict";

    // If the real jQuery file is missing, stop quietly (app.js already shows a red warning).
    if (typeof $ === "undefined") {
        return;
    }

    /* ==========================================================================
     PART 1 : REACT TO EVENTS SENT BY app.js
     These two handlers are attached to "document" at once (not inside ready),
     so they work no matter when app.js sends the event.
     ========================================================================== */

    // 1a) A shared "toast" message at the bottom of the screen.
    //     Chain: create -> appendTo -> fadeIn -> delay -> fadeOut -> remove
    function showToast(message) {
        $("<div class='brew-toast' role='status'></div>") // create an element from an HTML string
            .text(message) // text() = safe plain text
            .appendTo("body")
            .fadeIn(200) // Unit 4.3 effect
            .delay(1800) // wait 1.8 seconds
            .fadeOut(400, function () {
                $(this).remove();
            }); // after fading, remove() deletes it from the page
    }

    // 1b) "cart:changed" is sent by app.js whenever the cart changes.
    $(document).on("cart:changed", function (event) {
        var info = event.originalEvent.detail; // data sent with the custom event
        if (info.action === "add") {
            showToast(info.name + " added to your order 🛒");
        }
        if (info.action === "order") {
            showToast("Order placed - enjoy! ☕");
        }
        // little "pulse" on the cart number: fade out and in again (method chaining)
        $("#cartBadge").fadeOut(120).fadeIn(120);
    });

    // 1c) "menu:rendered" is sent by app.js after it (re)draws the menu cards.
    $(document).on("menu:rendered", function () {
        decorateCards();
        applyMenuFilters();
    });

    /* ==========================================================================
     PART 2 : MENU FILTERS  (menu.html)
     The cards are <article class="menu-item" data-category=".." data-name=".." ...>
     applyMenuFilters() reads the search word, the active category button and the
     "Veg only" box, then shows or hides each card.
     ========================================================================== */

    var activeCategory = "all"; // which category button is selected

    function applyMenuFilters() {
        var $cards = $(".menu-col"); // class selector: every card column
        if ($cards.length === 0) {
            return;
        } // not the menu page, or not drawn yet

        var term = $("#menuSearch").val().trim().toLowerCase(); // val() = GET the typed text
        var vegOnly = $("#vegOnly").is(":checked");
        var visibleCount = 0;

        $cards.each(function () {
            // .each() runs the function for every card
            var $card = $(this).find(".menu-item"); // traversing: find() looks INSIDE the column
            var matchesCategory =
                activeCategory === "all" ||
                $card.attr("data-category") === activeCategory;
            var matchesVeg = !vegOnly || $card.attr("data-veg") === "true";
            var searchableText = [
                $card.attr("data-name"),
                $card.attr("data-category").toLowerCase(),
                $card.attr("data-tags"),
                $card.attr("data-desc"),
            ].join(" ");
            var matchesTerm =
                term === "" || searchableText.indexOf(term) !== -1;

            if (matchesCategory && matchesVeg && matchesTerm) {
                visibleCount++;
                $(this).stop(true, true).fadeIn(250); // show with a fade
            } else {
                $(this).stop(true, true).hide(); // hide immediately
            }
        });

        $("#resultCount").text(
            "Showing " + visibleCount + " of " + $cards.length + " items",
        ); // text() = SET
        $("#noResults").toggle(visibleCount === 0); // toggle(true) shows, toggle(false) hides
    }

    // Category buttons. They are created later by app.js, so the handler is attached to
    // "document" and filtered with ".filter-btn" (this is called event delegation in jQuery).
    $(document).on("click", ".filter-btn", function () {
        activeCategory = $(this).attr("data-category");
        $(this)
            .addClass("active") // highlight the clicked button...
            .siblings()
            .removeClass("active"); // ...and un-highlight the others (siblings())
        applyMenuFilters();
    });

    // Arrow keys move between the category buttons (next() / prev() traversing).
    $(document).on("keydown", ".filter-btn", function (event) {
        if (event.key === "ArrowRight") {
            $(this).next(".filter-btn").trigger("focus");
        }
        if (event.key === "ArrowLeft") {
            $(this).prev(".filter-btn").trigger("focus");
        }
    });

    // Search box: filter while typing (keyup) and when pasted (input)
    $(document).on("keyup input", "#menuSearch", applyMenuFilters);
    // Veg checkbox: change event
    $(document).on("change", "#vegOnly", applyMenuFilters);
    // Pressing Enter / clicking "Search": event.preventDefault() stops the page from reloading
    $(document).on("submit", "#menuSearchForm", function (event) {
        event.preventDefault();
        applyMenuFilters();
    });
    // Reset button: after the browser clears the form, show everything again
    $(document).on("reset", "#menuSearchForm", function () {
        setTimeout(function () {
            $(".filter-btn").first().trigger("click"); // first() = the "All" button
        }, 0);
    });

    /* ==========================================================================
     PART 3 : MENU CARD EXTRAS
     ========================================================================== */

    // Called after every redraw of the menu.
    function decorateCards() {
        // 3a) Red "Bestseller" ribbon on cards whose data-tags contain the word "bestseller".
        //     Attribute selector  [data-tags~='bestseller']  = attribute contains this WORD.
        //     prepend() inserts INSIDE the figure, at the START.
        $(".menu-item[data-tags~='bestseller'] .item-figure").prepend(
            "<span class='ribbon'>★ Bestseller</span>",
        );

        // 3b) A small hint BEFORE the grid, added only once (before() inserts OUTSIDE, above the element)
        if ($("#menuHint").length === 0) {
            $("#menuGrid").before(
                "<p id='menuHint' class='small text-muted'>Tip: double-click a picture to ❤ it.</p>",
            );
        }
        // 3c) after() inserts OUTSIDE, below the element: a GST note under the result count (once)
        if ($("#gstNote").length === 0) {
            $("#resultCount").after(
                "<p id='gstNote' class='small text-muted mb-2'>All prices are in ₹ and GST is added at checkout.</p>",
            );
        }
    }

    // 3d) DOUBLE-CLICK a picture = like it. toggleClass adds/removes the "liked" class (heart in CSS).
    $(document).on("dblclick", ".item-img", function () {
        var $card = $(this).closest(".menu-item");
        $card.toggleClass("liked");
        showToast(
            $card.hasClass("liked")
                ? "Added to favourites ❤"
                : "Removed from favourites",
        );
    });

    // 3e) A label that FOLLOWS THE MOUSE over a picture. event.pageX / pageY = mouse position.
    //     ".tip" is a namespace: it lets us remove ONLY this handler later with off().
    var $tip = $("<div class='cursor-tip'>Double-click to ❤</div>").appendTo(
        "body",
    );
    function enableTips() {
        $(document).on("mousemove.tip", ".item-figure", function (event) {
            $tip.css({ left: event.pageX + 14, top: event.pageY + 14 }).show(); // css() with an object sets many styles
        });
        $(document).on("mouseleave.tip", ".item-figure", function () {
            $tip.hide();
        });
    }
    function disableTips() {
        $(document).off(".tip"); // off() removes the handlers
        $tip.hide();
    }
    enableTips();

    /* ==========================================================================
     PART 4 : FORMS
     ========================================================================== */

    // 4a) Validate ONE field when the visitor leaves it (blur event).
    //     CafeApp.validateField() lives in app.js and returns {valid, message}.
    $(document).on(
        "blur",
        "#reserveForm .form-control, #reserveForm .form-select, #feedbackForm .form-control",
        function () {
            var result = window.CafeApp.validateField(this);
            if (this.value === "" && !this.required) {
                return;
            }
            $(this)
                .toggleClass("is-invalid", !result.valid) // red border when invalid
                .toggleClass("is-valid", result.valid) // green border when valid
                .next(".invalid-feedback")
                .text(result.message); // next() = the red message element under the field
        },
    );

    // 4b) While a field has focus, darken its label (parent() = the row that contains the input).
    $(document).on(
        "focus",
        "#reserveForm .form-control, #reserveForm .form-select",
        function () {
            $(this).parent().parent().addClass("field-focus");
        },
    );
    $(document).on(
        "blur",
        "#reserveForm .form-control, #reserveForm .form-select",
        function () {
            $(this).parent().parent().removeClass("field-focus");
        },
    );

    // 4c) Newsletter form in the footer (on every page).
    $(document).on("submit", "#newsletterForm", function (event) {
        event.preventDefault();
        var email = $("#newsEmail").val().trim();
        var $message = $("#newsMsg");
        if (window.CafeApp.PATTERNS.email.test(email)) {
            $message
                .removeClass("text-warning")
                .addClass("text-success")
                .text("Thanks! Weekly offers will arrive at " + email)
                .fadeIn();
            $("#newsEmail").val(""); // val("") clears the box
        } else {
            $message
                .removeClass("text-success")
                .addClass("text-warning")
                .text("Please enter a valid email address.")
                .fadeIn();
        }
    });

    /* ==========================================================================
     PART 5 : HOME PAGE
     ========================================================================== */

    function initHome() {
        if ($("#specialText").length === 0) {
            return;
        } // not the home page

        // 5a) AJAX with load(): fetches data/specials.txt and puts it inside #specialText.
        //     AJAX only works on a web server (see README). On file:// the error branch runs.
        $("#specialText").load(
            "data/specials.txt",
            function (response, status) {
                if (status === "error") {
                    $(this).text(
                        "Today's Special: Caramel Cold Coffee + Butter Croissant combo for just ₹260. (Run on a web server to load this from a file.)",
                    );
                }
            },
        );

        // 5b) AJAX with $.get(): the barista's tip. .fail() runs if the request fails.
        $.get("data/tip.txt", function (data) {
            $("#tipText").text(data);
        }).fail(function () {
            $("#tipText").text(
                "Barista tip: freshly ground beans make the best cup.",
            );
        });

        // 5c) Hide / show the special with a sliding effect (slideToggle = slideUp or slideDown)
        $("#toggleSpecial").on("click", function () {
            var $box = $("#specialBox");
            $box.slideToggle(400);
            $(this).text(
                $(this).text() === "Hide special"
                    ? "Show special"
                    : "Hide special",
            );
        });

        // 5d) one(): the handler runs ONLY ONE time, then removes itself.
        $("#claimOffer").one("click", function () {
            $(this).text("Offer claimed ✓").attr("disabled", "disabled"); // attr() sets an attribute
            $("#offerMsg")
                .html("Use code <mark>BREW10</mark> in your cart for 10% off!")
                .slideDown();
        });

        // 5e) "Read more" in Our Story: slideDown / slideUp
        var storyOpen = false;
        $("#readMore").on("click", function () {
            if (storyOpen) {
                $("#moreAbout").slideUp(300);
                $(this).text("Read more");
            } else {
                $("#moreAbout").slideDown(300);
                $(this).text("Show less");
            }
            storyOpen = !storyOpen;
        });

        // 5f) Testimonials: click = highlight one; hover = shadow. on() accepts an OBJECT of events.
        $(".testimonial")
            .on("click", function () {
                $(this)
                    .addClass("highlight")
                    .siblings(".testimonial")
                    .removeClass("highlight");
            })
            .on({
                mouseenter: function () {
                    $(this).addClass("hovering");
                },
                mouseleave: function () {
                    $(this).removeClass("hovering");
                },
            });

        // 5g) Gentle animation: the open/closed pill grows slightly then returns (animate()).
        $("#openStatus")
            .animate({ opacity: 0.4 }, 400)
            .animate({ opacity: 1 }, 400);
    }

    /* ==========================================================================
     PART 6 : CONTACT PAGE - FAQ buttons
     <details> opens when it has the "open" attribute.
     ========================================================================== */
    function initContact() {
        $("#expandAll").on("click", function () {
            $("details.faq").attr("open", "open");
        });
        $("#collapseAll").on("click", function () {
            $("details.faq").removeAttr("open");
        });
        // After the form is reset, empty() clears leftover confirmation content
        $("#reserveForm").on("reset", function () {
            $("#reserveResult").empty();
        });
    }

    /* ==========================================================================
     PART 7 : ALL PAGES
     ========================================================================== */

    function initEveryPage() {
        // Navbar shrinks when you scroll; back-to-top button fades in/out.
        $(window).on("scroll", function () {
            var scrolled = $(this).scrollTop(); // scrollTop() = how far the page is scrolled
            $("#mainNav").toggleClass("scrolled", scrolled > 40);
            if (scrolled > 400) {
                $("#backToTop").fadeIn(200);
            } else {
                $("#backToTop").fadeOut(200);
            }
        });
        $("#backToTop").on("click", function () {
            $("html, body").animate({ scrollTop: 0 }, 600); // animate() smooth scroll to the top
        });

        // Selectors from 4.6: group selector, attribute selector, child selector
        $("h1, h2").css("letter-spacing", "0.3px"); // group: all h1 and h2
        $("a[href^='http']").attr({
            target: "_blank",
            rel: "noopener noreferrer",
        }); // external links open in a new tab
        $(".navbar-nav > li > a").attr("data-nav", "link"); // child selector ( > )
        $("footer a").css("text-decoration", "underline"); // descendant selector

        // If an image fails to load, show the logo. (error() is gone, so we use on("error"))
        $("img").on("error", function () {
            $(this).off("error").attr("src", "images/logo.svg");
        });

        // Footer button: $("*") = EVERY element. Draws a dashed red outline on all elements to show the layout.
        $("#debugBtn").on("click", function () {
            $("*").toggleClass("debug-outline");
            $(this).text(
                $(this).text() === "Show layout outlines"
                    ? "Hide layout outlines"
                    : "Show layout outlines",
            );
        });
    }

    /* ==========================================================================
     PART 8 : DOCUMENT READY
     Code inside runs after the HTML is ready, so the elements exist.
     (The short form  $(function(){ ... })  does exactly the same.)
     ========================================================================== */
    $(document).ready(function () {
        initEveryPage();
        initHome();
        initContact();
        applyMenuFilters(); // in case the menu was drawn before this file was ready
    });
})(window.jQuery);

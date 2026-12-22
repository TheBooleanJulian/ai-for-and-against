/* Progressive enhancements for AI, For and Against: theme toggle, casebook
   filters and section highlighting. All content works without JavaScript. */
(function () {
  "use strict";

  var root = document.documentElement;
  var themeToggle = document.getElementById("theme-toggle");

  function syncThemeButton() {
    if (!themeToggle) return;
    var isDark = root.getAttribute("data-theme") !== "light";
    var label = isDark ? "Switch to light theme" : "Switch to dark theme";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
  }

  syncThemeButton();

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem("afa-theme", next);
      } catch (error) {
        /* Private browsing or blocked storage: the choice lasts for this page view. */
      }
      syncThemeButton();
    });
  }

  var bar = document.getElementById("casebook-bar");
  var grid = document.getElementById("casebook-grid");
  var status = document.getElementById("filter-status");
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var sides = Array.prototype.slice.call(document.querySelectorAll(".side[data-side]"));

  function setFilter(filter) {
    buttons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-filter") === filter ? "true" : "false");
    });

    var showFor = filter !== "against";
    var showAgainst = filter !== "for";

    sides.forEach(function (side) {
      var isFor = side.getAttribute("data-side") === "for";
      side.hidden = isFor ? !showFor : !showAgainst;
    });

    grid.classList.toggle("is-single", filter !== "both");

    if (status) {
      if (filter === "for") {
        status.textContent = "Showing 9 case files for the case that AI creates broad value.";
      } else if (filter === "against") {
        status.textContent = "Showing 9 case files for the case that deployment creates serious harms.";
      } else {
        status.textContent = "Showing all 18 case files.";
      }
    }
  }

  if (bar && grid && buttons.length && sides.length === 2) {
    bar.hidden = false;
    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        setFilter(button.getAttribute("data-filter"));
      });
    });
    setFilter("both");
  }

  /* Highlight the current section in the top navigation where supported. */
  if ("IntersectionObserver" in window) {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll(".topnav a[href^='#']"));
    var linksById = {};
    navLinks.forEach(function (link) {
      linksById[link.getAttribute("href").slice(1)] = link;
    });
    var sections = Object.keys(linksById)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    if (sections.length) {
      var clearActive = function () {
        navLinks.forEach(function (link) {
          link.classList.remove("is-active");
          link.removeAttribute("aria-current");
        });
      };
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var link = linksById[entry.target.id];
          if (!link) return;
          clearActive();
          link.classList.add("is-active");
          link.setAttribute("aria-current", "location");
        });
      }, { rootMargin: "-25% 0px -65% 0px", threshold: 0 });
      sections.forEach(function (section) { observer.observe(section); });
    }
  }
})();

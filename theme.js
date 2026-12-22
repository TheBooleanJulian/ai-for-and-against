/* Set the colour theme before first paint to avoid a flash. */
(function () {
  var theme = "dark";
  try {
    var stored = window.localStorage.getItem("afa-theme");
    if (stored === "dark" || stored === "light") {
      theme = stored;
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      theme = "light";
    }
  } catch (error) {
    /* Storage or matchMedia can be blocked; dark remains the default. */
  }
  document.documentElement.setAttribute("data-theme", theme);
})();

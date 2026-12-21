/* Wolf Valley — arranque. */
(function () {
  "use strict";
  function boot() {
    window.Lobo.ui.init();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

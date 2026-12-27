/* The showcase: a shelf of books and one reader. It opens the books one after another until the visitor takes over. */
(function () {
  "use strict";
  var NEXT = window.NEXT;
  var root = document.getElementById("library");
  if (!root) return;
  var projects = NEXT.projects || [], current = 0;

  var reader = NEXT.bookReader(root.querySelector("[data-reader]"), {
    vh: 0.68,
    onEnd: function () { choose((current + 1) % projects.length); reader.play(); }
  });

  var shelf = root.querySelector("[data-shelf]");
  projects.forEach(function (p, i) {
    var c = ((NEXT.books || {})[p.slug] || {}).spine || {};
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bk-spine";
    b.style.setProperty("--cloth", c.cloth || "#16120E");
    b.style.setProperty("--foil", c.ink || "#F5F0E6");
    /* a thicker book has a wider spine, and no two stand exactly as tall */
    b.style.width = Math.round((c.thick || 72) * 0.64) + "px";
    b.style.height = [210, 198, 204, 192][i % 4] + "px";
    var s = document.createElement("span");
    s.textContent = p.title;
    b.appendChild(s);
    b.addEventListener("click", function () { reader.stop(); choose(i); });
    shelf.appendChild(b);
  });

  function choose(i) {
    current = i;
    reader.open(projects[i].slug);
    Array.prototype.forEach.call(shelf.children, function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    try { history.replaceState(null, "", "#" + projects[i].slug); } catch (e) {}
  }

  var wanted = projects.map(function (p) { return p.slug; }).indexOf(location.hash.slice(1));
  choose(wanted > -1 ? wanted : 0);
  /* a link to one book waits for the visitor; so does anyone who asked for less motion */
  if (wanted < 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) reader.play();
})();

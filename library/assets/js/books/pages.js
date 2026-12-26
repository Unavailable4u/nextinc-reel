/* Turns one project into the pages of its book. Needs projects.js; uses films.js, team.js and books.js when present. */
(function () {
  "use strict";
  var NEXT = (window.NEXT = window.NEXT || {});
  var STATUS = { live: "Live", beta: "Beta", "coming-soon": "Coming soon, in development", prototype: "Prototype", completed: "Completed" };
  var CAT = { web: "Web", app: "Mobile", ai: "AI & LLM", saas: "SaaS", research: "Research" };

  function e(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  }
  function web(u) { return /^https?:\/\//i.test(u || ""); }
  function list(items) { return "<ul>" + items.map(function (t) { return "<li>" + e(t) + "</li>"; }).join("") + "</ul>"; }
  function paras(body) { return [].concat(body || []).map(function (t) { return "<p>" + e(t) + "</p>"; }).join(""); }

  /* A cover: cloth drawn in CSS, with the painted cover on top when that file exists. */
  function cover(p, x, side) {
    var c = x.spine || { cloth: "#16120E", ink: "#F5F0E6" };
    var text = side === "front"
      ? "<h2>" + e(p.title) + "</h2><p>" + e(p.year) + "</p>"
      : "<p>" + e(p.summary) + "</p>";
    return '<div class="bk-cover" style="--cloth:' + e(c.cloth) + ";--foil:" + e(c.ink) + '">' +
      '<div class="bk-cover__text">' + text + "</div>" +
      (x.painted ? '<img src="assets/books/covers/' + e(p.slug) + "-" + side + '.webp" alt="" onerror="this.remove()">' : "") + "</div>";
  }

  /* Draws page i of a book into box. A long text gets slightly smaller type rather than being cut off. */
  NEXT.renderPage = function (box, book, i) {
    var pg = book.pages[i];
    var folio = pg.kind === "cover" || pg.kind === "blank" ? "" :
      '<div class="bk-folio"><span>' + e(book.project.title) + "</span><span>" + i + "</span></div>";
    box.innerHTML = '<div class="bk-page bk-page--' + pg.kind + '">' + pg.html + folio + "</div>";
    var body = box.querySelector(".bk-body"), size = 17;
    while (body && body.scrollHeight > body.clientHeight && size > 13) body.parentNode.style.fontSize = --size + "px";
  };

  NEXT.bookPages = function (slug) {
    var p = (NEXT.projects || []).filter(function (q) { return q.slug === slug; })[0];
    if (!p) return null;
    var x = (NEXT.books || {})[slug] || {};
    var pages = [];

    function add(kind, html, dwell) { pages.push({ kind: kind, html: html, dwell: dwell }); }
    function text(html, dwell) {
      add("text", '<div class="bk-body">' + html + "</div>", dwell || 6500);
    }

    add("cover", cover(p, x, "front"), 2600);

    var authors = (NEXT.team || []).map(function (t) { return t.name; });
    text('<div class="bk-title"><h2>' + e(p.title) + "</h2><p><i>" + e(p.summary) + "</i></p>" +
      "<p>" + authors.map(e).join("<br>") + "</p><p>" + e((NEXT.site || {}).name) + ", " + e(p.year) + "</p></div>", 3500);

    text("<h3>About the project</h3>" + paras(p.abstract || p.summary) +
      (p.tags ? '<p class="bk-small">' + p.tags.map(e).join(", ") + "</p>" : ""), 8000);

    var L = p.links || {};
    var links = [["Visit", L.live], ["Source code", L.repo], ["Documentation", L.docs]]
      .concat((L.more || []).map(function (m) { return [m.label, m.url]; }))
      .filter(function (l) { return web(l[1]); })
      .map(function (l) { return '<li><a href="' + e(l[1]) + '" target="_blank" rel="noopener">' + e(l[0]) + "</a></li>"; }).join("");
    text("<h3>Where it stands</h3>" +
      '<dl class="bk-facts"><dt>Status</dt><dd>' + e(STATUS[p.status] || p.status) + "</dd>" +
      "<dt>Year</dt><dd>" + e(p.year) + "</dd><dt>Category</dt><dd>" + e(CAT[p.category] || p.category) + "</dd>" +
      (p.role ? "<dt>Role</dt><dd>" + e(p.role) + "</dd>" : "") + "</dl>" +
      paras(p.outcome) + (links ? '<ul class="bk-links">' + links + "</ul>" : ""), 8000);

    var g = x.progress;
    if (g) {
      var block = function (h, items) { return items && items.length ? "<h4>" + h + "</h4>" + list(items) : ""; };
      text("<h3>Progress" + (g.asOf ? ", " + e(g.asOf) : "") + "</h3>" +
        block("Done", g.done) + block("In progress", g.now) + block("Next", g.next), 8000);
    }

    if (p.brief || p.approach) {
      text((p.brief ? "<h3>The brief</h3>" + paras(p.brief) : "") +
        (p.approach ? "<h3>Our approach</h3>" + paras(p.approach) : ""), 9000);
    }
    (p.sections || []).forEach(function (s) {
      text("<h3>" + e(s.title) + "</h3>" + paras(s.body) + (s.list ? list(s.list) : ""));
    });

    var figs = [];
    if (p.cover && !x.skipCover) figs.push({ src: p.cover, alt: p.title, caption: p.title });
    figs = figs.concat((p.gallery || []).filter(function (f) { return f.src; }), x.figures || []);
    figs.forEach(function (f, i) {
      add("figure", '<figure class="bk-fig"><button type="button" data-zoom aria-label="Enlarge figure ' + (i + 1) + '">' +
        '<img src="' + e(f.src) + '" alt="' + e(f.alt) + '"></button>' +
        "<figcaption><b>Fig. " + (i + 1) + ".</b> " + e(f.caption) + "</figcaption></figure>", 5000);
    });

    (NEXT.films || []).filter(function (f) { return f.project === slug || f.id === p.video; }).forEach(function (f) {
      var poster = (x.posters || {})[f.id] || f.poster;
      var yt = f.provider === "youtube" && f.src;
      var playable = yt || (f.provider === "mp4" && f.src);
      add("film", '<div class="bk-body"><h3>' + e(f.title) + "</h3><p><i>" + e(f.sub) + "</i></p>" +
        '<div class="bk-video">' + (poster ? '<img src="' + e(poster) + '" alt="">' : "") +
        (playable ? '<button type="button" class="bk-play" data-provider="' + e(f.provider) + '" data-src="' + e(f.src) +
          '" data-title="' + e(f.title) + '">Play film' + (f.duration ? " (" + e(f.duration) + ")" : "") + "</button>" : "") + "</div>" +
        (yt ? '<p><a href="https://youtu.be/' + encodeURIComponent(f.src) + '" target="_blank" rel="noopener">Watch on YouTube</a></p>'
            : playable ? "" : "<p>Film coming soon.</p>") + "</div>", 7000);
    });

    /* cover + an even number of inside pages + back cover, so spreads always pair up */
    if ((pages.length - 1) % 2) add("blank", "", 1500);
    add("cover", cover(p, x, "back"), 3000);
    return { project: p, pages: pages };
  };
})();

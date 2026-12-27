/* Turns one project into the pages of its book. Needs projects.js; uses films.js, team.js and books.js when present.
   A project with a written book (assets/data/content/) is set by flow.js, which must be loaded first; any other project
   gets a short book made from its entry in projects.js. */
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

  /* the written books put their names and films on the shelf's data */
  (function () {
    var content = NEXT.content || {}, projects = NEXT.projects || (NEXT.projects = []);
    Object.keys(content).forEach(function (slug) {
      var c = content[slug];
      var p = projects.filter(function (q) { return q.slug === slug; })[0];
      if (!p && c.project) {
        var at = projects.map(function (q) { return q.slug; }).indexOf(c.after);
        projects.splice(at > -1 ? at + 1 : projects.length, 0, c.project);
      }
      if (p) p.title = c.title;
      (NEXT.films || []).forEach(function (f) {
        var change = (c.films || {})[f.id];
        if (change) Object.keys(change).forEach(function (k) { f[k] = change[k]; });
      });
      /* a film that films.js does not have is added from the book's own entry */
      Object.keys(c.films || {}).forEach(function (id) {
        var films = NEXT.films || (NEXT.films = []);
        if (c.films[id].src && !films.some(function (f) { return f.id === id; })) {
          films.push(Object.assign({ id: id, project: slug }, c.films[id]));
        }
      });
    });
  })();

  /* The printed borders, drawn as vectors so that they stay sharp on screen and in the PDF. */
  function svg(cls, w, h, body) {
    return '<svg class="' + cls + '" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true" focusable="false">' + body + "</svg>";
  }
  function rect(x0, y0, x1, y1, width, colour) {
    return '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) +
      '" fill="none" stroke="' + colour + '" stroke-width="' + width + '"/>';
  }
  function diamond(x, y, r, colour) {
    return '<path d="M' + x + " " + (y - r) + "l" + r + " " + r + "l" + -r + " " + r + "l" + -r + " " + -r + 'z" fill="' + colour + '"/>';
  }
  /* a double foil rule with a diamond at each corner; it keeps clear of the hinge groove on the spine side */
  function coverFrame(side) {
    var x0 = side === "front" ? 43 : 17, x1 = side === "front" ? 423 : 397, y0 = 18, y1 = 642, c = "currentColor";
    var corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(function (p) { return diamond(p[0], p[1], 5.5, c); }).join("");
    return svg("bk-frame", 440, 660, rect(x0, y0, x1, y1, 1.6, c) + rect(x0 + 6, y0 + 6, x1 - 6, y1 - 6, 0.7, c) + corners);
  }
  /* a fine rule round the text, with a short red corner piece inside each corner */
  function pageFrame() {
    var x0 = 18, x1 = 422, y0 = 18, y1 = 626;
    var corner = function (x, y, dx, dy) {
      return '<path d="M' + (x + 5 * dx) + " " + (y + 18 * dy) + "V" + (y + 5 * dy) + "H" + (x + 18 * dx) +
        '" fill="none" stroke="#C0102C" stroke-width="1.2"/>';
    };
    return svg("bk-frame", 440, 660, rect(x0, y0, x1, y1, 0.8, "#BFB195") +
      corner(x0, y0, 1, 1) + corner(x1, y0, -1, 1) + corner(x0, y1, 1, -1) + corner(x1, y1, -1, -1));
  }
  function ornament() {
    var c = "currentColor";
    return svg("bk-ornament", 120, 12, '<path d="M4 6H46M74 6H116" stroke="' + c + '" stroke-width=".8"/>' +
      diamond(60, 1, 5, c) + diamond(51, 3.5, 2.5, c) + diamond(69, 3.5, 2.5, c));
  }

  /* A cover: cloth drawn in CSS, with the painted cover on top when that file exists. */
  function cover(p, x, side) {
    var c = x.spine || { cloth: "#16120E", ink: "#F5F0E6" };
    var mark = x.emblem ? '<img class="bk-cover__mark" src="' + e(x.emblem) + '" alt="">' : "";
    var names = (NEXT.team || []).map(function (t) { return e(t.name); }).join(" &#183; ");
    var text = side === "front"
      ? mark + "<h2>" + e(p.title) + "</h2>" + (x.line ? "<p><i>" + e(x.line) + "</i></p>" : "") +
        '<p class="bk-cover__by">' + names + "</p>"
      : mark + "<p>" + e(p.summary) + "</p><p>" + e((NEXT.site || {}).name) + ", " + e(p.year) + "</p>";
    return '<div class="bk-cover" style="--cloth:' + e(c.cloth) + ";--foil:" + e(c.ink) + '">' +
      '<div class="bk-cover__text">' + text + "</div>" +
      (x.painted ? '<img class="bk-cover__art" src="assets/books/covers/' + e(p.slug) + "-" + side + '.webp" alt="" onerror="this.remove()">' : "") +
      coverFrame(side) + "</div>";
  }

  /* A book's front cover on its own, for showing it closed without setting its pages. */
  NEXT.bookCover = function (slug) {
    var p = (NEXT.projects || []).filter(function (q) { return q.slug === slug; })[0];
    return p ? '<div class="bk-page bk-page--cover">' + cover(p, (NEXT.books || {})[slug] || {}, "front") + "</div>" : "";
  };

  /* Draws page i of a book into box. A long text gets slightly smaller type rather than being cut off. */
  NEXT.renderPage = function (box, book, i) {
    var pg = book.pages[i];
    /* the book's name on left-hand pages, the chapter's on right-hand ones, the number on the outer side */
    var folio = pg.kind === "cover" || pg.kind === "blank" || pg.kind === "title" ? "" :
      '<div class="bk-folio">' + (i % 2 ? "<span>" + i + "</span><span>" + e(book.project.title) + "</span>"
        : "<span>" + e(pg.running || book.project.title) + "</span><span>" + i + "</span>") + "</div>";
    var art = pg.kind === "cover" ? "" : pageFrame() + (pg.kind === "blank" ? ornament() : "");
    box.innerHTML = '<div class="bk-page bk-page--' + pg.kind + '">' + art + pg.html + folio + "</div>";
    /* a set page is already measured; only the short books may need smaller type */
    var body = box.querySelector(".bk-body:not(.bk-text)"), size = 17;
    while (body && body.scrollHeight > body.clientHeight && size > 13) body.parentNode.style.fontSize = --size + "px";
  };

  /* cover, title page, contents, the chapters, and a last page only when the count needs one; back cover */
  var made = {};
  function writtenBook(p, x, c, authors) {
    var ready = !document.fonts || document.fonts.check('16px "CMU Serif"');
    if (made[p.slug] && made[p.slug].ready === ready) return made[p.slug].book;
    var body = NEXT.flow(c.chapters), pages = [], FIRST = 3;
    function add(kind, html, dwell, running) { pages.push({ kind: kind, html: html, dwell: dwell, running: running }); }

    add("cover", cover(p, x, "front"), 2600);
    add("title", '<div class="bk-body"><div class="bk-title"><h2>' + e(c.title) + "</h2><p><i>" + e(c.subtitle) + "</i></p>" +
      ornament() + "<p>" + authors.map(e).join("<br>") + '</p><p class="bk-imprint">' + e((NEXT.site || {}).name) + "<br>" +
      e(p.year) + "</p></div></div>", 3500);

    var toc = c.chapters.map(function (ch, i) {
      var at = 0;
      body.some(function (pg, k) { at = k; return pg.opens.indexOf(i) > -1; });
      at += FIRST;
      return '<li><a href="#bk-p' + at + '" data-goto="' + at + '"><span>' + e(ch.title) + "</span><b>" + at + "</b></a></li>";
    }).join("");
    add("contents", '<div class="bk-body"><h3>Contents</h3><ol class="bk-toc">' + toc + "</ol></div>", 4500, "Contents");

    body.forEach(function (pg) {
      var chars = pg.html.replace(/<[^>]*>/g, "").length;
      add("text", '<div class="bk-body bk-text">' + pg.html + "</div>",
        Math.round(Math.min(9000, 4000 + chars * 3.5)), c.chapters[pg.chapter].title);
    });

    /* the inside pages must pair up into spreads */
    if ((pages.length - 1) % 2) {
      add("colophon", '<div class="bk-body"><div class="bk-colophon">' + ornament() + "<p><b>" + e(c.title) + "</b></p>" +
        "<p>Put together by " + e((NEXT.site || {}).name) + " from the project&#8217;s own material. " +
        "The facts are as they stood when it was written, in " + e(p.year) + ".</p>" +
        "<p>Set in Computer Modern.</p>" + ((NEXT.site || {}).url ? '<p><a href="' + e(NEXT.site.url) +
        '" target="_blank" rel="noopener">' + e(NEXT.site.url.replace(/^https?:\/\/(www\.)?/, "")) + "</a></p>" : "") +
        ornament() + "</div></div>", 3000, e(c.title));
    }
    add("cover", cover(p, x, "back"), 3000);
    var book = { project: p, pages: pages };
    made[p.slug] = { ready: ready, book: book };
    return book;
  }

  /* the faces the pages are measured in; a book is set again once they are all here */
  NEXT.bookFonts = function () {
    if (!document.fonts) return Promise.resolve();
    return Promise.all(["400 16px", "italic 400 16px", "700 16px", "italic 700 16px"].map(function (f) {
      return document.fonts.load(f + ' "CMU Serif"');
    })).then(function () { made = {}; }, function () {});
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
    var written = (NEXT.content || {})[slug];
    if (written && NEXT.flow) return writtenBook(p, x, written, authors);
    text('<div class="bk-title"><h2>' + e(p.title) + "</h2><p><i>" + e(p.summary) + "</i></p>" + ornament() +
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

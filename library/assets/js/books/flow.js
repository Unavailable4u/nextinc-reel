/* Sets a written book into pages. NEXT.flow(chapters, figureNumber) returns the body pages of a book:
   [{ html, chapter, opens: [chapter indexes that start on this page] }].
   Every block is placed on a page of the real size and measured, so a page is filled to its foot: paragraphs, lists and
   tables carry over to the next page, a heading never ends a page, and a figure that does not fit waits for the top of the
   next page while the text goes on. A chapter starts a new page only when too little of the current one is left.

   A chapter is { title, blocks: [...] }. A block is one of
     "a paragraph"                      **bold** and `code` work inside any text
     { h: "Subheading" }
     { ul: ["item"] }  { ol: ["item"] }
     { table: { head: [], rows: [[]] } }
     { terms: [["Term", "what it means"]] }
     { fig: "path", w: 1200, h: 800, cap: "Caption" }
     { figs: [fig, fig] }               two figures side by side
     { stats: [["148", "of 150 frames"]] }
     { steps: [["Name", "what happens"]] }
     { quote: "A line worth setting apart" }
     { note: "An aside" }
     { code: ["line", "line"] }
     { links: [["Label", "https://..."]] }
     { film: "film id in films.js" }
     { people: [[photo, name, role, link]] }
     { sign: ["Name", "Role"] }         a name under a preface */
(function () {
  "use strict";
  var NEXT = (window.NEXT = window.NEXT || {});

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
  }
  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>");
  }

  function figure(f, n) {
    return '<figure class="bk-plate" style="--ratio:' + (f.w / f.h).toFixed(4) + '">' +
      '<button type="button" data-zoom aria-label="Enlarge figure ' + n + '">' +
      '<img src="' + esc(f.fig) + '" alt="' + esc(f.cap) + '" width="' + f.w + '" height="' + f.h + '"></button>' +
      "<figcaption><b>Fig. " + n + ".</b> " + rich(f.cap) + "</figcaption></figure>";
  }

  function film(id) {
    var f = (NEXT.films || []).filter(function (q) { return q.id === id; })[0];
    if (!f) return "";
    var yt = f.provider === "youtube" && f.src, playable = yt || (f.provider === "mp4" && f.src);
    var poster = f.bookPoster || f.poster;
    return '<div class="bk-film"><div class="bk-video">' + (poster ? '<img src="' + esc(poster) + '" alt="">' : "") +
      (playable ? '<button type="button" class="bk-play" data-provider="' + esc(f.provider) + '" data-src="' + esc(f.src) +
        '" data-title="' + esc(f.title) + '">Play film' + (f.duration ? " (" + esc(f.duration) + ")" : "") + "</button>" : "") +
      '</div><p class="bk-small">' + esc(f.title) + ". " + esc(f.sub) + "." +
      (yt ? ' <a href="https://youtu.be/' + encodeURIComponent(f.src) + '" target="_blank" rel="noopener">Watch on YouTube</a>' : "") +
      "</p></div>";
  }

  /* A block as markup. "part" writes some of its items, so that a list or a table can be carried over. */
  function markup(b, state) {
    var items = function (tag, list, from) {
      return "<" + tag + (from ? ' start="' + (from + 1) + '"' : "") + ">" +
        list.map(function (t) { return "<li>" + rich(t) + "</li>"; }).join("") + "</" + tag + ">";
    };
    var cells = function (tag, row) {
      return "<tr>" + row.map(function (c) { return "<" + tag + ">" + rich(c) + "</" + tag + ">"; }).join("") + "</tr>";
    };
    if (typeof b === "string") return "<p>" + rich(b) + "</p>";
    /* a figure also has an "h", its height: it is looked for first */
    if (b.fig) return figure(b, ++state.fig);
    if (b.h) return "<h4>" + rich(b.h) + "</h4>";
    if (b.ul) return items("ul", b.ul);
    if (b.ol) return items("ol", b.ol, b.from);
    if (b.table) {
      return '<table class="bk-table">' + (b.table.head ? "<thead>" + cells("th", b.table.head) + "</thead>" : "") +
        "<tbody>" + b.table.rows.map(function (r) { return cells("td", r); }).join("") + "</tbody></table>";
    }
    if (b.terms) {
      return '<dl class="bk-terms">' + b.terms.map(function (t) {
        return "<div><dt>" + rich(t[0]) + "</dt><dd>" + rich(t[1]) + "</dd></div>";
      }).join("") + "</dl>";
    }
    if (b.steps) {
      return '<ol class="bk-steps"' + (b.from ? ' style="counter-reset:step ' + b.from + '"' : "") + ">" + b.steps.map(function (t) {
        return "<li><b>" + rich(t[0]) + "</b><span>" + rich(t[1]) + "</span></li>";
      }).join("") + "</ol>";
    }
    if (b.stats) {
      return '<div class="bk-stats">' + b.stats.map(function (s) {
        return "<div><b>" + rich(s[0]) + "</b><span>" + rich(s[1]) + "</span></div>";
      }).join("") + "</div>";
    }
    if (b.figs) return '<div class="bk-pair">' + b.figs.map(function (f) { return figure(f, ++state.fig); }).join("") + "</div>";
    if (b.quote) return "<blockquote>" + rich(b.quote) + "</blockquote>";
    if (b.note) return '<p class="bk-note">' + rich(b.note) + "</p>";
    if (b.code) return "<pre>" + b.code.map(esc).join("\n") + "</pre>";
    if (b.links) {
      return '<dl class="bk-linklist">' + b.links.map(function (l) {
        return "<div><dt>" + rich(l[0]) + '</dt><dd><a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' +
          esc(l[1].replace(/^https?:\/\//, "").replace(/\/$/, "")) + "</a></dd></div>";
      }).join("") + "</dl>";
    }
    if (b.film) return film(b.film);
    if (b.people) {
      return '<div class="bk-people">' + b.people.map(function (p) {
        return "<div><img src=\"" + esc(p[0]) + "\" alt=\"\" width=\"1\" height=\"1\"><p><b>" + rich(p[1]) + "</b><br>" + rich(p[2]) +
          (p[3] ? '<br><a href="' + esc(p[3]) + '" target="_blank" rel="noopener">' + (/linkedin\.com/.test(p[3]) ? "LinkedIn" : "Website") + "</a>" : "") +
          "</p></div>";
      }).join("") + "</div>";
    }
    if (b.sign) return '<p class="bk-sign">' + b.sign.map(rich).join("<br>") + "</p>";
    return "";
  }

  /* the list a block carries over by, if it can be divided */
  function parts(b) {
    if (b.ul) return { key: "ul", list: b.ul };
    if (b.ol) return { key: "ol", list: b.ol };
    if (b.terms) return { key: "terms", list: b.terms };
    if (b.steps) return { key: "steps", list: b.steps };
    if (b.table) return { key: "table", list: b.table.rows };
    return null;
  }
  function slice(b, p, from, to) {
    var out = {};
    if (p.key === "table") out.table = { head: b.table.head, rows: p.list.slice(from, to) };
    else {
      out[p.key] = p.list.slice(from, to);
      out.from = (b.from || 0) + from;
    }
    return out;
  }

  NEXT.flow = function (chapters) {
    var host = document.createElement("div");
    host.className = "bk bk-setter";
    host.innerHTML = '<div class="bk-page"><div class="bk-body bk-text"></div></div>';
    document.body.appendChild(host);
    var body = host.querySelector(".bk-body");
    var H = body.clientHeight;
    var pages = [], waiting = [], state = { fig: 0 }, current = 0, opens = [];

    function used() {
      var last = body.lastElementChild;
      return last ? last.offsetTop + last.offsetHeight : 0;
    }
    function fits() { return used() <= H + 0.5; }
    function empty() { return !body.firstElementChild; }
    function add(html) {
      var t = document.createElement("div");
      t.innerHTML = html;
      var n = t.firstChild;
      if (n) body.appendChild(n);
      return n;
    }
    function push() {
      if (empty()) return;
      /* the running head names the chapter at the top of the page */
      var chapter = !opens.length ? current : body.firstElementChild.classList.contains("bk-chapter") ? opens[0] : Math.max(0, opens[0] - 1);
      pages.push({ html: body.innerHTML, chapter: chapter, opens: opens });
      body.innerHTML = "";
      opens = [];
    }
    /* the next page, with the figures that were waiting at its head */
    function turn() {
      push();
      while (waiting.length) {
        var n = waiting.shift();
        body.appendChild(n);
        if (!fits() && body.firstElementChild !== n) {
          body.removeChild(n);
          waiting.unshift(n);
          push();
        }
      }
    }
    function flush() { while (waiting.length) turn(); }

    function paragraph(text, cls) {
      var open = cls ? '<p class="' + cls + '">' : "<p>";
      var n = add(open + rich(text) + "</p>");
      if (fits()) return;
      var words = text.split(" "), lo = 0, hi = words.length, line = parseFloat(getComputedStyle(n).lineHeight) || 23;
      while (lo < hi) {
        var mid = Math.ceil((lo + hi) / 2);
        n.innerHTML = rich(words.slice(0, mid).join(" "));
        if (fits()) lo = mid; else hi = mid - 1;
      }
      /* never a single line left at the foot of a page, or carried to the head of the next */
      var cut = lo;
      var whole = function (from, to) { return (words.slice(from, to).join(" ").match(/`|\*\*/g) || []).length % 2 === 0; };
      while (cut > 0 && (words.length - cut < 9 || !whole(0, cut))) cut--;
      n.innerHTML = rich(words.slice(0, cut).join(" "));
      if (cut === 0 || n.offsetHeight < line * 1.9) {
        body.removeChild(n);
        if (empty()) { add(open + rich(text) + "</p>"); return; }
        turn();
        return paragraph(text, cls);
      }
      /* the last line is set to the full measure only if it was filled: words may have been held back */
      if (cut === lo) n.classList.add("is-cut");
      turn();
      paragraph(words.slice(cut).join(" "), "is-carried");
    }

    function divisible(b, p) {
      var n = add(markup(b, state));
      if (fits()) return;
      body.removeChild(n);
      var k;
      for (k = p.list.length - 1; k > 0; k--) {
        n = add(markup(slice(b, p, 0, k), state));
        if (fits()) break;
        body.removeChild(n);
      }
      /* short items: two at least on each side, where there are enough of them */
      if (k > 0 && (p.key === "ul" || p.key === "ol" || p.key === "table") && p.list.length >= 4 && (k < 2 || p.list.length - k < 2)) {
        body.removeChild(n);
        k = k < 2 ? 0 : p.list.length - 2;
        if (k) add(markup(slice(b, p, 0, k), state));
      }
      if (k === 0) {
        if (empty()) { add(markup(b, state)); return; }
        /* a heading goes over with the list it introduces */
        var head = body.lastElementChild;
        if (head.tagName === "H4") body.removeChild(head); else head = null;
        turn();
        if (head) body.appendChild(head);
        return divisible(b, p);
      }
      turn();
      divisible(slice(b, p, k, p.list.length), p);
    }

    /* a figure may give up some of its size to stay where it is mentioned */
    function picture(b) {
      var n = add(markup(b, state));
      if (fits()) return;
      var img = n.querySelector("img");
      if (b.fig) {
        var tall = img.offsetHeight, over = used() - H, want = tall - over;
        if (want >= tall * 0.66 && want >= 124) {
          img.parentNode.style.width = Math.floor(img.offsetWidth * want / tall) + "px";
          if (fits()) return;
          img.parentNode.style.width = "";
        }
      }
      body.removeChild(n);
      if (empty()) { body.appendChild(n); return; }
      waiting.push(n);
    }

    function solid(b) {
      var n = add(markup(b, state));
      if (!n || fits() || body.firstElementChild === n) return;
      body.removeChild(n);
      var head = body.lastElementChild;
      if (head && head.tagName === "H4") body.removeChild(head); else head = null;
      turn();
      if (head) body.appendChild(head);
      body.appendChild(n);
    }

    function place(b) {
      var p = typeof b === "string" ? null : parts(b);
      if (typeof b === "string") return paragraph(b);
      if (b.fig || b.figs) return picture(b);
      if (p) return divisible(b, p);
      if (b.h) {
        var n = add(markup(b, state));
        /* room for the heading and three lines of what follows it */
        if (used() > H - 72 && body.firstElementChild !== n) {
          body.removeChild(n);
          turn();
          body.appendChild(n);
        }
        return;
      }
      solid(b);
    }

    chapters.forEach(function (ch, i) {
      flush();
      if (!empty() && H - used() < H * 0.34) turn();
      current = i;
      opens.push(i);
      add('<header class="bk-chapter' + (empty() ? "" : " is-run-on") + '"><span>Chapter ' + (i + 1) + "</span><h3>" +
        rich(ch.title) + "</h3></header>");
      var first = true;
      ch.blocks.forEach(function (b) {
        if (first && typeof b === "string") paragraph(b, "bk-first");
        else place(b);
        first = false;
      });
    });
    flush();
    push();
    host.remove();
    return pages;
  };
})();

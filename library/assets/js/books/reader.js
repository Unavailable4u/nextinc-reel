/* The book reader. NEXT.bookReader(element, { slug, onEnd }) puts an open book in the element.
   Needs pages.js. Returns { open(slug), play(), stop(), next(), prev() }.
   The two visible pages are always flat; a page only bends while it is turning, so links and video keep working.
   The bend uses the numbers of the film's sheets (src/config/sheets.ts, src/book/sheetShape.ts): a leaf is cut into narrow
   strips, the gutter stays flat, the outer edge curls, leaves late, lands late and rebounds a little. Covers are boards and
   stay rigid. A closed book is a solid: two boards with rounded corners and a block of pages between them. */
(function () {
  "use strict";
  var NEXT = (window.NEXT = window.NEXT || {});
  var W = 440, H = 660;
  /* room around the pages: for the boards, the tilted closed book and the page that rises towards the reader */
  var PADX = 34, PADY = 76;

  /* one turn: the film's 54 frames at 60 fps; then the free edge settles */
  var TURN_MS = 900, SETTLE_MS = 320, STRIPS = 18;
  var BEND = { curl: 38 * Math.PI / 180, curlPow: 1.4, wPow: 1.6, lag: 0.12 };
  var FLUTTER = { angle: 2.5 * Math.PI / 180, tau: 0.12, hz: 9 };
  var BLOB = { max: 0.34, contact: 9, spread: 0.8 };

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }

  /* cubic-bezier(0.65, 0, 0.35, 1), the film's "signature" ease */
  function ease(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    var lo = 0, hi = 1, u = t, i, x;
    for (i = 0; i < 24; i++) {
      x = 3 * u * (1 - u) * (1 - u) * 0.65 + 3 * u * u * (1 - u) * 0.35 + u * u * u;
      if (x < t) lo = u; else hi = u;
      u = (lo + hi) / 2;
    }
    return 3 * u * u * (1 - u) + u * u * u;
  }

  /* the angle of the sheet at u (0 gutter, 1 outer edge): 0 lies where it started, PI lies on the other side */
  function sheetAngle(u, P, landSec, rigid) {
    if (rigid) return Math.PI * P;
    var w = Math.pow(u, BEND.wPow);
    var a = Math.PI * clamp01((P - BEND.lag * w) / (1 - BEND.lag));
    a -= BEND.curl * Math.pow(Math.max(Math.sin(Math.PI * P), 0), BEND.curlPow) * w;
    if (P >= 0.9999) {
      a -= FLUTTER.angle * Math.exp(-landSec / FLUTTER.tau) * 0.5 * (1 - Math.cos(2 * Math.PI * FLUTTER.hz * landSec)) * w;
    }
    return Math.min(Math.max(a, 0), Math.PI);
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  }

  /* one side of the book: the board and page edges of an open book, the solid of a closed one, and the page itself */
  function slotHtml(side) {
    var boards = "", k;
    for (k = 1; k <= 6; k++) boards += '<i class="bk-board bk-board--front" style="--k:' + k + '"></i>';
    for (k = 6; k >= 0; k--) boards += '<i class="bk-board bk-board--back" style="--k:' + k + '"></i>';
    return '<div class="bk-slot ' + side + ' is-empty"><i class="bk-case"></i><i class="bk-stack"></i>' +
      '<div class="bk-solid">' + boards +
        '<i class="bk-edge bk-edge--spine"></i><i class="bk-edge bk-edge--fore"></i>' +
        '<i class="bk-edge bk-edge--head"></i><i class="bk-edge bk-edge--tail"></i></div>' +
      '<div class="bk-box"></div></div>';
  }

  NEXT.bookReader = function (host, opts) {
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");
    var book, views = [], v = 0, single = false, busy = false, playing = false, timer = 0, seen = true;
    var turning = null;

    host.classList.add("bk", "bk-reader");
    host.innerHTML =
      '<div class="bk-view" tabindex="0" role="group" aria-roledescription="book"><div class="bk-stage">' +
        '<div class="bk-spread">' + slotHtml("bk-left") + slotHtml("bk-right") + '</div></div></div>' +
      '<div class="bk-bar"><button type="button" data-act="prev">Previous page</button>' +
        '<span class="bk-count" aria-live="polite"></span>' +
        '<button type="button" data-act="next">Next page</button>' +
        '<button type="button" data-act="play">Play</button>' +
        '<a class="bk-download" download>Download PDF</a></div>' +
      '<dialog class="bk-zoom"><form method="dialog"><button>Close</button></form><img alt=""></dialog>';

    function $(s) { return host.querySelector(s); }
    var view = $(".bk-view"), stage = $(".bk-stage"), spread = $(".bk-spread");
    var left = $(".bk-left"), right = $(".bk-right"), zoom = $(".bk-zoom"), playBtn = $('[data-act="play"]');

    function makeViews() {
      var n = book.pages.length, out = [], i;
      if (single) { for (i = 0; i < n; i++) out.push([null, i]); return out; }
      out.push([null, 0]);
      for (i = 1; i < n - 1; i += 2) out.push([i, i + 1]);
      out.push([n - 1, null]);
      return out;
    }

    function isCover(i) { return i != null && book.pages[i].kind === "cover"; }

    function fill(slot, i) {
      var box = slot.querySelector(".bk-box");
      slot.classList.toggle("is-empty", i == null);
      slot.classList.toggle("is-cover", isCover(i));
      slot.classList.toggle("is-end", i != null && i === book.pages.length - 1);
      if (i == null) { box.innerHTML = ""; return; }
      NEXT.renderPage(box, book, i);
      /* the stack of page edges grows on the left and shrinks on the right as the book is read */
      var read = i / (book.pages.length - 1);
      slot.style.setProperty("--stack", Math.round(3 + 13 * (slot === left ? read : 1 - read)) + "px");
    }

    /* where the book stands: centred; a closed book is turned a little so its thickness shows */
    function frame(b) {
      var shift = single ? 0 : b[0] == null ? -W / 2 : b[1] == null ? W / 2 : 0;
      var cx = single ? W / 2 : b[0] == null ? W * 1.5 : b[1] == null ? W / 2 : W;
      var only = b[0] == null ? b[1] : b[1] == null ? b[0] : null;
      var closed = isCover(only);
      var rx = closed ? -8 : 0, ry = closed ? (only === 0 ? -30 : 30) : 0;
      spread.style.transform = "translateX(" + shift + "px) translate3d(" + cx + "px," + H / 2 + "px,0) rotateX(" + rx +
        "deg) rotateY(" + ry + "deg) translate3d(" + -cx + "px," + -H / 2 + "px,0)";
    }

    function status() {
      $(".bk-count").textContent = (v + 1) + " of " + views.length;
      $('[data-act="prev"]').disabled = v === 0;
      $('[data-act="next"]').disabled = v === views.length - 1;
    }

    function show(t) {
      v = t;
      fill(left, views[t][0]); fill(right, views[t][1]);
      frame(views[t]); status();
    }

    /* a page drawn once, off screen but in the document so long text can be measured; the strips take copies of it */
    function drawFace(i, gutter) {
      if (i == null) return null;
      var box = el("div", "bk-measure");
      spread.appendChild(box);
      NEXT.renderPage(box, book, i);
      var page = box.firstChild;
      box.remove();
      if (!single && !isCover(i)) page.appendChild(el("i", "bk-gutter bk-gutter--" + gutter));
      return page;
    }

    function makeFace(cls, page, offset) {
      var face = el("div", "bk-face" + cls + (page ? "" : " is-empty"));
      if (page) {
        var copy = page.cloneNode(true);
        copy.style.marginLeft = offset + "px";
        face.appendChild(copy);
      }
      var shadeBox = el("i", "bk-shade");
      face.appendChild(shadeBox);
      return { el: face, shade: shadeBox };
    }

    /* The leaf: strips hinged one after another from the gutter. mirror: it starts on the left and turns to the right. */
    function makeLeaf(frontPage, backPage, mirror, rigid) {
      var leaf = el("div", "bk-leaf" + (mirror ? " is-mirror" : "") + (rigid ? " is-board" : ""));
      var n = rigid ? 1 : STRIPS, w = W / n, o = rigid ? 0 : 1.4, strips = [], j, k;
      leaf.style.left = (single ? 0 : W) + "px";
      for (j = 0; j < n; j++) {
        var strip = el("div", "bk-strip");
        var inner = -j * w, outer = -(W - (j + 1) * w - o);
        var front = makeFace("", frontPage, mirror ? outer : inner);
        var back = makeFace(" bk-face--back", backPage, mirror ? inner : outer);
        strip.style.width = (w + o) + "px";
        if (mirror) strip.style.left = -(w + o) + "px";
        strip.appendChild(front.el);
        /* a board has an edge */
        if (rigid) for (k = 1; k < 6; k++) { var e = el("i", "bk-ply"); e.style.transform = "translateZ(" + -1.5 * k + "px)"; strip.appendChild(e); }
        strip.appendChild(back.el);
        leaf.appendChild(strip);
        strips.push({ el: strip, front: front, back: back });
      }
      return { el: leaf, strips: strips, width: w };
    }

    /* light on one face of a strip: from l at its left edge to r at its right, with no step where two strips meet */
    function shade(face, k, l, r) {
      face.shade.style.background = "linear-gradient(90deg,rgba(27,15,8," + (k * l).toFixed(3) + "),rgba(27,15,8," + (k * r).toFixed(3) + "))";
    }

    /* puts the strips and the shadow under them where they belong at progress P */
    function pose(T, P, landSec) {
      var n = T.leaf.strips.length, w = T.leaf.width, dir = T.mirror ? -1 : 1, x = 0, z = 0, lo = 0, hi = 0, top = 0, j;
      function at(u) {
        var a = sheetAngle(u, P, landSec, T.rigid);
        return T.flip ? Math.PI - a : a;
      }
      for (j = 0; j < n; j++) {
        var s = T.leaf.strips[j], th = at(T.rigid ? 1 : (j + 0.5) / n);
        s.el.style.transform = "translate3d(" + (dir * x).toFixed(2) + "px,0," + (z + 0.8).toFixed(2) + "px) rotateY(" +
          (-dir * th).toFixed(4) + "rad)";
        /* light falls off as the paper stands up; the two ends of a strip are shaded apart, so the curve reads as one surface */
        var a0 = 1 - Math.abs(Math.cos(at(T.rigid ? 1 : j / n))), a1 = 1 - Math.abs(Math.cos(at(T.rigid ? 1 : (j + 1) / n)));
        shade(s.front, 0.34, T.mirror ? a1 : a0, T.mirror ? a0 : a1);
        shade(s.back, 0.42, T.mirror ? a0 : a1, T.mirror ? a1 : a0);
        x += Math.cos(th) * w;
        z += Math.sin(th) * w;
        lo = Math.min(lo, x); hi = Math.max(hi, x); top = Math.max(top, z);
      }
      /* the shadow lies on whichever page the sheet is over */
      var near = x >= 0;
      var screenRight = T.mirror ? !near : near;
      var from = near ? 0 : Math.max(0, -hi), to = near ? hi : -lo, spreadPx = BLOB.spread * top;
      var x0 = Math.max(0, from - spreadPx), x1 = Math.min(W, to + spreadPx);
      var rise = smooth((top - 2) / BLOB.contact), fall = 1 - smooth((top - 0.35 * W) / (0.55 * W));
      var under = screenRight ? right : left;
      var origin = single ? 0 : W;
      T.shadow.style.left = (screenRight ? origin + x0 : origin - x1) + "px";
      T.shadow.style.width = Math.max(0, x1 - x0) + "px";
      T.shadow.style.opacity = under.classList.contains("is-empty") || (single && !screenRight) ? 0 : BLOB.max * rise * fall;
    }

    function endTurn() {
      if (!turning) return;
      var T = turning;
      turning = null;
      cancelAnimationFrame(T.raf);
      T.leaf.el.remove(); T.shadow.remove();
      busy = false;
      show(T.to);
    }

    function go(t) {
      /* a page that has landed and is only settling does not hold up the next one */
      if (turning && turning.landed) endTurn();
      if (busy || t === v || t < 0 || t >= views.length) return;
      if (still.matches || Math.abs(t - v) !== 1) return show(t);
      var a = views[v], b = views[t], fwd = t > v;
      var mirror = !fwd && !single;
      /* the page on each face of the leaf */
      var fi, bi;
      if (single) { fi = fwd ? a[1] : b[1]; bi = null; }
      else if (fwd) { fi = a[1]; bi = b[0]; }
      else { fi = a[0]; bi = b[1]; }
      var rigid = isCover(fi) || isCover(bi);
      var T = {
        to: t, mirror: mirror, rigid: rigid, flip: single && !fwd, landed: false,
        leaf: makeLeaf(drawFace(fi, mirror ? "right" : "left"), drawFace(bi, mirror ? "left" : "right"), mirror, rigid),
        shadow: el("i", "bk-blob")
      };
      busy = true;
      turning = T;
      spread.appendChild(T.shadow);
      spread.appendChild(T.leaf.el);
      pose(T, 0, 0);

      if (single) { if (fwd) fill(right, b[1]); }
      else if (fwd) fill(right, b[1]);
      else fill(left, b[0]);
      frame(b);

      var start = null;
      T.raf = requestAnimationFrame(function tick(now) {
        if (turning !== T) return;
        if (start === null) start = now;
        var ms = now - start, P = ease(ms / TURN_MS);
        T.landed = ms >= TURN_MS;
        pose(T, P, Math.max(0, ms - TURN_MS) / 1000);
        if (ms < TURN_MS + (rigid ? 0 : SETTLE_MS)) T.raf = requestAnimationFrame(tick);
        else endTurn();
      });
    }

    /* ---- auto play ---- */
    function filmOn() { return !!host.querySelector(".bk-video iframe, .bk-video video"); }
    function setPlaying(on) {
      playing = on;
      clearTimeout(timer);
      playBtn.textContent = on ? "Pause" : "Play";
      if (on) wait();
    }
    function wait() {
      var ms = views[v].reduce(function (sum, i) { return sum + (i == null ? 0 : book.pages[i].dwell); }, 0);
      timer = setTimeout(step, views[v][0] != null && views[v][1] != null ? ms * 0.75 : ms);
    }
    function step() {
      if (!playing) return;
      if (document.hidden || !seen || filmOn() || zoom.open || busy) { timer = setTimeout(step, 1000); return; }
      if (v < views.length - 1) { go(v + 1); wait(); }
      else if (opts.onEnd) opts.onEnd();
      else setPlaying(false);
    }

    /* ---- input ---- */
    function turn(d) {
      setPlaying(false);
      if (turning && turning.landed) endTurn();
      go(v + d);
    }

    host.querySelector(".bk-bar").addEventListener("click", function (ev) {
      var act = ev.target.getAttribute("data-act");
      if (act === "prev") turn(-1);
      else if (act === "next") turn(1);
      else if (act === "play") {
        if (!playing && v === views.length - 1) show(0);
        setPlaying(!playing);
      }
    });

    var startX = null;
    view.addEventListener("pointerdown", function (ev) {
      startX = ev.target.closest("a,button,iframe,video") ? null : ev.clientX;
    });
    view.addEventListener("pointercancel", function () { startX = null; });
    view.addEventListener("pointerup", function (ev) {
      if (startX == null) return;
      var dx = ev.clientX - startX, box = view.getBoundingClientRect();
      startX = null;
      if (Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1);
      else turn(ev.clientX > box.left + box.width / 2 ? 1 : -1);
    });
    view.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight") turn(1);
      else if (ev.key === "ArrowLeft") turn(-1);
      else return;
      ev.preventDefault();
    });

    view.addEventListener("click", function (ev) {
      var z = ev.target.closest("[data-zoom]"), play = ev.target.closest(".bk-play");
      if (z) {
        setPlaying(false);
        var pic = z.querySelector("img"), big = zoom.querySelector("img");
        big.src = pic.src; big.alt = pic.alt;
        zoom.showModal();
      }
      if (play) {
        setPlaying(false);
        var media, src = play.getAttribute("data-src");
        if (play.getAttribute("data-provider") === "youtube") {
          media = el("iframe");
          media.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(src) + "?autoplay=1&rel=0";
          media.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
          media.allowFullscreen = true;
        } else {
          media = el("video");
          media.src = src; media.controls = media.autoplay = media.playsInline = true;
        }
        media.title = play.getAttribute("data-title");
        play.parentNode.replaceChildren(media);
      }
    });

    /* ---- size ---- */
    function fit() {
      var width = view.clientWidth;
      if (!width || !book) return;
      var narrow = width < 640;
      /* never rebuild under a film: turning the phone for full screen must not stop it */
      if (narrow !== single && !document.fullscreenElement && !filmOn() && !busy) {
        var page = views[v][1] == null ? views[v][0] : views[v][1];
        single = narrow;
        views = makeViews();
        for (var i = 0; i < views.length; i++) if (views[i].indexOf(page) > -1) break;
        show(i);
      }
      var w = (single ? W : W * 2) + PADX * 2;
      /* opts.vh: the most of the screen height the book may take */
      var s = Math.min(width / w, Math.max(360, window.innerHeight * (opts.vh || 0.8)) / H, 1.15);
      var page = w - PADX * 2;
      stage.style.width = page + "px";
      stage.style.transform = "scale(" + s + ")";
      stage.style.left = (width - page * s) / 2 + "px";
      stage.style.top = PADY * s + "px";
      view.style.height = (H + PADY * 2) * s + "px";
      view.style.marginBlock = -(PADY - 34) * s + "px";
      host.classList.toggle("is-single", single);
    }

    function open(slug) {
      var next = NEXT.bookPages(slug);
      if (!next) return false;
      if (turning) {
        cancelAnimationFrame(turning.raf);
        turning.leaf.el.remove(); turning.shadow.remove();
        turning = null;
      }
      book = next;
      busy = false;
      var look = ((NEXT.books || {})[slug] || {}).spine || {};
      host.style.setProperty("--cloth", look.cloth || "#16120E");
      host.style.setProperty("--t", look.thick || 72);
      views = makeViews();
      view.setAttribute("aria-label", book.project.title + ". Use the arrow keys to turn pages.");
      var link = $(".bk-download");
      link.href = "assets/books/pdf/" + slug + ".pdf";
      link.setAttribute("download", slug + ".pdf");
      show(0);
      fit();
      if (playing) setPlaying(true);
      return true;
    }

    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(view);
    window.addEventListener("resize", fit);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.2 }).observe(view);
    }

    if (opts.slug) open(opts.slug);
    /* measure the text again once the real fonts have arrived */
    if (document.fonts) document.fonts.ready.then(function () { if (book && !busy && !filmOn()) show(v); });

    return {
      open: open,
      play: function () { setPlaying(true); },
      stop: function () { setPlaying(false); },
      next: function () { turn(1); },
      prev: function () { turn(-1); }
    };
  };
})();

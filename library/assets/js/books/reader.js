/* The book reader. NEXT.bookReader(element, options) puts a book in the element. Pages turn on a click, a swipe or the
   arrow keys. Needs pages.js. Returns { open(slug), next(), prev(), close(done), coverBox(), fit() }.
   Options, all optional: slug; vh, the most of the screen height the book may take; flat, a closed book faces straight on
   (the library flies its books in and out that way); room(), the width and height the book has to itself.
   The two visible pages are always flat; a page only bends while it is turning, so links and video keep working.
   The bend uses the numbers of the film's sheets (src/config/sheets.ts, src/book/sheetShape.ts): a leaf is cut into narrow
   strips, the gutter stays flat, the outer edge curls, leaves late, lands late and rebounds a little. Each strip is projected
   here and drawn as a flat four-cornered shape in back-to-front order, so no two layers cut through each other. Covers are
   boards: rigid, larger than the pages, and on screen all the way through a turn. */
(function () {
  "use strict";
  var NEXT = (window.NEXT = window.NEXT || {});
  var W = 440, H = 660;
  /* room around the pages: for the boards, the tilted closed book and the page that rises towards the reader */
  var PADX = 34, PADY = 76;
  /* a board stands SQ past the pages at the head, tail and fore-edge. THIN: the block under one side of an open book */
  var SQ = 14, BOARD_W = W + SQ, BOARD_H = H + SQ * 2, BOARD_T = 7, THIN = 16, PERSPECTIVE = 2600;

  /* one turn: the film's 54 frames at 60 fps; then the free edge settles */
  var TURN_MS = 700, SETTLE_MS = 320, STRIPS = 18;
  /* how much faster a turn runs while more clicks are waiting behind it */
  var HURRY = 3.2;
  /* a book with a room of its own: from the head of the board to the tip of the bookmark, and a farther eye, so a
     turning page does not rise far past the edges of the screen */
  var ROOM_H = 706, ROOM_EYE = 4200;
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
    for (k = 5; k >= 0; k--) boards += '<i class="bk-board bk-board--back" style="--k:' + k + '"></i>';
    var front = "";
    for (k = 5; k >= 1; k--) front += '<i class="bk-board bk-board--front" style="--k:' + k + '"></i>';
    return '<div class="bk-slot ' + side + ' is-empty"><i class="bk-case"></i><i class="bk-stack"></i>' +
      '<div class="bk-solid">' + boards +
        '<i class="bk-edge bk-edge--spine"></i><i class="bk-edge bk-edge--fore"></i>' + front + '</div>' +
      '<div class="bk-box"></div></div>';
  }

  NEXT.bookReader = function (host, opts) {
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");
    var book, views = [], v = 0, goal = 0, single = false, busy = false, closing = false;
    var eye = opts.room ? ROOM_EYE : PERSPECTIVE;
    var turning = null;

    host.classList.add("bk", "bk-reader");
    host.innerHTML =
      '<div class="bk-view" tabindex="0" role="group" aria-roledescription="book"><div class="bk-stage">' +
        '<div class="bk-spread"><i class="bk-ribbon"></i>' + slotHtml("bk-left") + slotHtml("bk-right") + '</div></div></div>' +
      '<p class="bk-count" aria-live="polite"></p>' +
      '<a class="bk-download" download><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path d="M12 3v12M6.5 10 12 15.5 17.5 10M4.5 20h15" fill="none" stroke="currentColor" stroke-width="1.8" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg></a>' +
      '<dialog class="bk-zoom"><form method="dialog"><button>Close</button></form><img alt=""></dialog>';

    function $(s) { return host.querySelector(s); }
    var view = $(".bk-view"), stage = $(".bk-stage"), spread = $(".bk-spread");
    var left = $(".bk-left"), right = $(".bk-right"), zoom = $(".bk-zoom");
    var ribbon = $(".bk-ribbon");

    function makeViews() {
      var n = book.pages.length, out = [], i;
      if (single) { for (i = 0; i < n; i++) out.push([null, i]); return out; }
      out.push([null, 0]);
      for (i = 1; i < n - 1; i += 2) out.push([i, i + 1]);
      out.push([n - 1, null]);
      return out;
    }

    function isCover(i) { return i != null && book.pages[i].kind === "cover"; }

    /* how thick the stack of page edges is beside page i: it grows on the left and shrinks on the right */
    function stackFor(slot, i) {
      var read = i / (book.pages.length - 1);
      return Math.round(3 + 8 * (slot === left ? read : 1 - read));
    }

    function fill(slot, i) {
      var box = slot.querySelector(".bk-box");
      slot.classList.remove("is-block");
      slot.style.removeProperty("--t");
      slot.classList.toggle("is-empty", i == null);
      slot.classList.toggle("is-cover", isCover(i));
      if (i == null) { box.innerHTML = ""; return; }
      NEXT.renderPage(box, book, i);
      slot.style.setProperty("--stack", stackFor(slot, i) + "px");
      /* a picture is there in the same frame as its page */
      Array.prototype.forEach.call(box.querySelectorAll("img"), function (im) { im.decoding = "sync"; });
    }

    /* where the book stands: centred; a closed book is turned a little so its thickness shows */
    function stance(b) {
      var only = b[0] == null ? b[1] : b[1] == null ? b[0] : null;
      var closed = isCover(only);
      /* the bookmark hangs from the spine and stays with the book through every turn */
      var spine = single ? 0 : W, t = Number(host.style.getPropertyValue("--t")) || 72;
      return {
        closed: closed,
        ribbonX: !closed ? spine - 6 : !single && b[1] == null ? spine - 44 : spine + 30,
        ribbonZ: closed ? -t / 2 : -12,
        shift: single ? 0 : b[0] == null ? -W / 2 : b[1] == null ? W / 2 : 0,
        cx: single ? W / 2 : b[0] == null ? W * 1.5 : b[1] == null ? W / 2 : W,
        rx: closed && !opts.flat ? -8 : 0,
        ry: closed && !opts.flat ? (single || only === 0 ? -30 : 30) : 0
      };
    }

    /* Pages that face the reader are drawn flat, with no 3D layers: the browser then paints the type at its true size at
       once, where a 3D layer can show soft for a moment after a turn. */
    function level(p) { return !p.rx && !p.ry; }

    /* puts the book in stance p, or part of the way (k, 0 to 1) from stance o to it */
    function place(p, o, k) {
      function mix(name) { return o ? o[name] + (p[name] - o[name]) * k : p[name]; }
      var cx = mix("cx"), flat = level(p) && (!o || level(o));
      host.classList.toggle("is-flat", flat);
      host.classList.toggle("is-shut", p.closed && (!o || o.closed));
      if (flat) {
        spread.style.transform = "translateX(" + mix("shift") + "px)";
        ribbon.style.transform = "translateX(" + mix("ribbonX") + "px)";
        return;
      }
      spread.style.transform = "translateX(" + mix("shift") + "px) translate3d(" + cx + "px," + H / 2 + "px,0) rotateX(" + mix("rx") +
        "deg) rotateY(" + mix("ry") + "deg) translate3d(" + -cx + "px," + -H / 2 + "px,0)";
      ribbon.style.transform = "translate3d(" + mix("ribbonX") + "px,0," + mix("ribbonZ") + "px)";
    }

    function frame(b) { place(stance(b)); }

    function status() {
      $(".bk-count").textContent = (v + 1) + " of " + views.length;
    }

    function show(t) {
      v = t;
      fill(left, views[t][0]); fill(right, views[t][1]);
      frame(views[t]); status();
    }

    /* to another place without a turn (a new book, back to the start): nothing slides about, the book fades in */
    function jump(t) {
      goal = t;
      show(t);
      if (!opts.flat && !still.matches && stage.animate) stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
    }

    /* a page drawn once, off screen but in the document so long text can be measured; the leaf takes copies of it */
    function drawPage(i, side) {
      var box = el("div", "bk-measure");
      spread.appendChild(box);
      NEXT.renderPage(box, book, i);
      var page = box.firstChild;
      box.remove();
      if (!single && !isCover(i)) page.appendChild(el("i", "bk-gutter bk-gutter--" + (side === "r" ? "left" : "right")));
      return page;
    }

    /* one face of one strip: the part of a page that starts "offset" from the strip's left edge */
    function makeFace(cls, page, offset) {
      var face = el("div", "bk-face " + cls);
      if (page) {
        var copy = page.cloneNode(true);
        copy.style.marginLeft = offset + "px";
        face.appendChild(copy);
      }
      var shadeBox = el("i", "bk-shade");
      face.appendChild(shadeBox);
      return { el: face, shade: shadeBox };
    }

    /* one face of a board, as it looks lying on the right ("r") or on the left ("l"). A cover index shows the outside of
       the board; any other index shows the inside, with that page on it; null is the bare endpaper (one-page view). */
    function boardFace(i, side) {
      var face = makeFace("bk-face--" + side + (isCover(i) ? " is-outside" : " is-inside"), null, 0);
      var x = side === "r" ? 0 : SQ;
      if (i == null) {
        var paper = el("i", "bk-endpaper");
        paper.style.left = x + "px";
        face.el.insertBefore(paper, face.shade);
      } else if (isCover(i)) {
        face.el.insertBefore(drawPage(i, side), face.shade);
      } else {
        var stack = el("i", "bk-stack"), page = drawPage(i, side);
        var px = stackFor(side === "r" ? right : left, i);
        stack.style.left = (side === "r" ? 0 : SQ - px) + "px";
        stack.style.width = (W + px) + "px";
        page.style.position = "absolute";
        page.style.left = x + "px";
        page.style.top = SQ + "px";
        face.el.insertBefore(stack, face.shade);
        face.el.insertBefore(page, face.shade);
      }
      return face;
    }

    /* The leaf: strips hinged one after another from the gutter. r and l are what it shows on the right and on the left. */
    function makeLeaf(r, l, board) {
      var leaf = el("div", "bk-leaf" + (board ? " is-board" : ""));
      var n = board ? 1 : STRIPS, w = (board ? BOARD_W : W) / n, o = board ? 0 : 1.5, strips = [], j;
      var rp = !board && r != null ? drawPage(r, "r") : null, lp = !board && l != null ? drawPage(l, "l") : null;
      for (j = 0; j < n; j++) {
        var strip = { w: w + o };
        strip.r = board ? boardFace(r, "r") : makeFace("bk-face--r", rp, -j * w);
        strip.l = board ? boardFace(l, "l") : makeFace("bk-face--l", lp, -(W - (j + 1) * w - o));
        strip.r.el.style.width = strip.l.el.style.width = (w + o) + "px";
        leaf.appendChild(strip.r.el); leaf.appendChild(strip.l.el);
        /* the edge of the board, seen as it stands up */
        if (board) { strip.rim = el("i", "bk-rim"); strip.rim.style.width = w + "px"; leaf.appendChild(strip.rim); }
        strips.push(strip);
      }
      return { el: leaf, strips: strips, width: w };
    }

    /* Puts a flat w x h element on the four corners of an upright trapezoid: left edge at x0 (from y0, h0 tall), right edge
       at x1 (from y1, h1 tall). This is the exact picture of a strip seen in perspective. */
    function drape(node, w, h, x0, y0, h0, x1, y1, h1) {
      if (x1 - x0 < 0.5) x1 = x0 + 0.5;
      var k = h0 / h1;
      node.style.transform = "matrix3d(" + [
        (x1 * k - x0) / w, (y1 * k - y0) / w, 0, (k - 1) / w,
        0, h0 / h, 0, 0,
        0, 0, 1, 0,
        x0, y0, 0, 1
      ].map(function (n) { return n.toFixed(8); }).join(",") + ")";
    }

    /* light on a face: from a at its left edge to b at its right, with no step where two strips meet */
    function shade(face, k, a, b) {
      face.shade.style.background = "linear-gradient(90deg,rgba(27,15,8," + (k * a).toFixed(3) + "),rgba(27,15,8," + (k * b).toFixed(3) + "))";
    }

    /* puts the leaf, the shadow under it and the block it uncovers where they belong at progress P */
    function pose(T, P, landSec) {
      var strips = T.leaf.strips, n = strips.length, w = T.leaf.width, board = T.board;
      var x = 0, z = 0, lo = 0, hi = 0, top = 0, j;
      var spine = single ? 0 : W;
      var height = board ? BOARD_H : H, head = board ? -SQ : 0;
      /* the book and the leaf move on the same clock */
      place(T.stance, T.from, ease(T.time));
      /* the eye: the middle of the stage, in the coordinates of the spread, which slides while a cover turns */
      var eyeX = (single ? W / 2 : W) - (T.from.shift + (T.stance.shift - T.from.shift) * ease(T.time)), eyeY = H / 2;
      function at(u) {
        var a = sheetAngle(u, P, landSec, board);
        return T.flip ? Math.PI - a : a;
      }
      function see(px, pz) {
        var s = eye / (eye - pz);
        return { x: eyeX + (spine + px - eyeX) * s, y: eyeY + (head - eyeY) * s, h: height * s };
      }
      function put(node, width, a, b) { drape(node, width, height, a.x, a.y, a.h, b.x, b.y, b.h); }

      for (j = 0; j < n; j++) {
        var strip = strips[j], th = at(board ? 1 : (j + 0.5) / n), cos = Math.cos(th), sin = Math.sin(th);
        var inner = see(x, z), outer = see(x + cos * strip.w, z + sin * strip.w);
        var onRight = outer.x >= inner.x, face = onRight ? strip.r : strip.l, hidden = onRight ? strip.l : strip.r;
        /* light falls off as the paper stands up; the two ends of a strip are shaded apart, so the curve reads as one surface */
        var a0 = 1 - Math.abs(Math.cos(at(board ? 1 : j / n))), a1 = 1 - Math.abs(Math.cos(at(board ? 1 : (j + 1) / n)));
        hidden.el.style.display = "none";
        face.el.style.display = "";
        /* the nearer strip is drawn over the farther one */
        face.el.style.zIndex = 10 + Math.round(z + sin * w / 2) * 20 + j;
        put(face.el, strip.w, onRight ? inner : outer, onRight ? outer : inner);
        shade(face, board ? 0.3 : onRight ? 0.34 : 0.4, onRight ? a0 : a1, onRight ? a1 : a0);
        if (board) {
          /* the thickness lies behind whichever face is showing */
          var back = onRight ? BOARD_T : -BOARD_T;
          var ri = see(x + sin * back, z - cos * back), ro = see(x + cos * w + sin * back, z + sin * w - cos * back);
          put(strip.rim, w, onRight ? ri : ro, onRight ? ro : ri);
          strip.rim.style.zIndex = face.el.style.zIndex - 1;
        }
        x += cos * w;
        z += sin * w;
        lo = Math.min(lo, x); hi = Math.max(hi, x); top = Math.max(top, z);
      }

      /* the shadow lies on whichever page the leaf is over */
      var onRightSide = x >= 0;
      var from = onRightSide ? Math.max(0, lo) : Math.max(0, -hi), to = onRightSide ? hi : -lo, grow = BLOB.spread * top;
      var x0 = Math.max(0, from - grow), x1 = Math.min(W, to + grow);
      var rise = smooth((top - 2) / BLOB.contact), fall = 1 - smooth((top - 0.35 * W) / (0.55 * W));
      var under = onRightSide ? right : left;
      T.shadow.style.left = (onRightSide ? spine + x0 : spine - x1) + "px";
      T.shadow.style.width = Math.max(0, x1 - x0) + "px";
      T.shadow.style.opacity = under.classList.contains("is-empty") || (single && !onRightSide) ? 0 : BLOB.max * rise * fall;

      /* under a cover, the block of pages keeps its thickness and flattens as the book opens (or grows as it closes) */
      if (T.block) {
        var full = Number(host.style.getPropertyValue("--t")) || 72;
        T.block.style.setProperty("--t", (T.opening ? full + (THIN - full) * P : THIN + (full - THIN) * P).toFixed(2));
      }
    }

    function dropLeaf() {
      var T = turning;
      turning = null;
      busy = false;
      if (!T) return null;
      cancelAnimationFrame(T.raf);
      T.leaf.el.remove(); T.shadow.remove();
      return T;
    }

    function endTurn() {
      var T = dropLeaf();
      if (!T) return;
      show(T.to);
      if (T.done) T.done();
    }

    /* to the spread that holds page i */
    function goPage(i) {
      var t = 0;
      views.forEach(function (w, k) { if (w.indexOf(i) > -1) t = k; });
      if (turning) endTurn();
      goal = t;
      if (Math.abs(t - v) > 1) jump(t);
      else advance();
    }

    /* one page on towards the place the clicks have asked for */
    function advance() {
      if (!busy && !closing && goal !== v) go(v + (goal > v ? 1 : -1));
    }

    /* done: called when the book has arrived. shut: swing straight to the front cover from wherever the book is open */
    function go(t, done, shut) {
      /* a page that has landed and is only settling does not hold up the next one */
      if (turning && turning.landed) endTurn();
      if (busy || t === v || t < 0 || t >= views.length) return;
      if (!shut && Math.abs(t - v) !== 1) return jump(t);
      if (still.matches) { show(t); if (done) done(); return; }
      var a = views[v], b = views[t], fwd = t > v;
      /* what the leaf shows when it lies on the right, and when it lies on the left */
      var r, l;
      if (single) { r = fwd ? a[1] : b[1]; l = null; }
      else if (fwd) { r = a[1]; l = b[0]; }
      else { r = b[1]; l = a[0]; }
      var last = book.pages.length - 1;
      /* one page at a time, only the front cover swings: at the end the last page lifts off the closed book */
      var board = single ? r === 0 : r === 0 || l === 0 || r === last || l === last;
      var T = {
        to: t, done: done, rate: done || goal === t ? 1 : HURRY, ms: shut ? TURN_MS * 0.8 : TURN_MS, board: board, flip: !fwd, landed: false, time: 0, from: stance(a), stance: stance(b),
        leaf: makeLeaf(r, l, board), shadow: el("i", "bk-blob"), block: null, opening: false
      };
      busy = true;
      turning = T;

      /* the side the leaf leaves shows what was underneath it; the side it goes to keeps its page until it lands */
      var uncovered = single || fwd ? right : left;
      if (!single || fwd) fill(uncovered, b[uncovered === left ? 0 : 1]);
      /* under a cover lies the block of pages: on the right for the front board, on the left for the back one */
      if (board) {
        T.block = single || r === 0 || l === 0 ? right : left;
        T.opening = T.from.closed;
        T.block.classList.add("is-block");
      }
      spread.appendChild(T.shadow);
      spread.appendChild(T.leaf.el);
      pose(T, 0, 0);

      var before = null, ms = 0;
      T.raf = requestAnimationFrame(function tick(now) {
        if (turning !== T) return;
        if (before !== null) ms += (now - before) * T.rate;
        before = now;
        var P;
        T.time = Math.min(1, ms / T.ms);
        P = ease(T.time);
        T.landed = ms >= T.ms;
        pose(T, P, Math.max(0, ms - T.ms) / 1000);
        /* the free edge settles only when no more clicks are waiting */
        var waiting = !T.done && goal !== T.to;
        if (ms < T.ms + (board || waiting ? 0 : SETTLE_MS)) T.raf = requestAnimationFrame(tick);
        else { endTurn(); advance(); }
      });
    }

    /* ---- input ---- */
    function turn(d) {
      if (closing || !book) return;
      var t = Math.max(0, Math.min(views.length - 1, goal + d));
      if (t === goal) return;
      goal = t;
      /* a click during a turn is never dropped: a landed page finishes now, one in the air speeds up */
      if (turning && turning.landed) endTurn();
      if (turning) turning.rate = HURRY;
      else advance();
    }

    /* shuts the book, then calls done: the back cover is opened again first, so the book always closes on its front */
    function close(done) {
      /* clicks that were still waiting are forgotten */
      closing = true;
      if (turning) endTurn();
      goal = v;
      if (zoom.open) zoom.close();
      if (v === 0) { if (done) done(); return; }
      if (v === views.length - 1) go(v - 1, function () { close(done); });
      else go(0, done, true);
    }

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
      var z = ev.target.closest("[data-zoom]"), play = ev.target.closest(".bk-play"), to = ev.target.closest("[data-goto]");
      if (to) {
        ev.preventDefault();
        goPage(+to.getAttribute("data-goto"));
      }
      if (z) {
        var pic = z.querySelector("img"), big = zoom.querySelector("img");
        big.src = pic.src; big.alt = pic.alt;
        zoom.showModal();
      }
      if (play) {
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
      var room = opts.room ? opts.room() : null;
      var width = room ? room.width : view.clientWidth;
      if (!width || !book) return;
      var narrow = width < 640;
      /* never rebuild under a film: turning the phone for full screen must not stop it */
      var filmOn = !!host.querySelector(".bk-video iframe, .bk-video video");
      if (narrow !== single && !document.fullscreenElement && !filmOn && !busy) {
        var page = views[v][1] == null ? views[v][0] : views[v][1];
        single = narrow;
        views = makeViews();
        for (var i = 0; i < views.length; i++) if (views[i].indexOf(page) > -1) break;
        goal = i;
        show(i);
      }
      var w = (single ? W : W * 2) + PADX * 2;
      var tall = room ? (room.height - 16) / ROOM_H : Math.max(360, window.innerHeight * (opts.vh || 0.8)) / H;
      var s = Math.min(width / w, tall, room ? 2 : 1.15);
      var page = w - PADX * 2;
      stage.style.width = page + "px";
      stage.style.transform = "scale(" + s + ")";
      stage.style.left = (view.clientWidth - page * s) / 2 + "px";
      /* in a room, head of the board and tip of the bookmark sit the same distance from the edges */
      stage.style.top = (PADY - (room ? ROOM_H / 2 - BOARD_H / 2 : 0)) * s + "px";
      view.style.height = (H + PADY * 2) * s + "px";
      view.style.marginBlock = room ? "0" : -(PADY - 34) * s + "px";
      host.classList.toggle("is-single", single);
    }

    function open(slug) {
      var next = NEXT.bookPages(slug);
      if (!next) return false;
      dropLeaf();
      book = next;
      var look = ((NEXT.books || {})[slug] || {}).spine || {};
      host.style.setProperty("--cloth", look.cloth || "#16120E");
      host.style.setProperty("--t", look.thick || 72);
      views = makeViews();
      view.setAttribute("aria-label", book.project.title + ". Use the arrow keys to turn pages.");
      v = goal = 0;
      closing = false;
      var link = $(".bk-download");
      link.href = "assets/books/pdf/" + slug + ".pdf";
      link.setAttribute("download", slug + ".pdf");
      link.title = "Download " + book.project.title + " (PDF)";
      link.setAttribute("aria-label", link.title);
      host.classList.toggle("is-single", single);
      jump(0);
      fit();
      return true;
    }

    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(view);
    window.addEventListener("resize", fit);

    if (opts.slug) open(opts.slug);
    /* set the pages again once the real fonts have arrived */
    NEXT.bookFonts().then(function () {
      if (!book || host.querySelector(".bk-video iframe, .bk-video video")) return;
      /* a turn in progress ends first, so that whoever asked for it still hears that it is done */
      if (turning) endTurn();
      book = NEXT.bookPages(book.project.slug);
      views = makeViews();
      goal = Math.min(v, views.length - 1);
      show(goal);
    });

    return {
      open: open,
      next: function () { turn(1); },
      prev: function () { turn(-1); },
      close: close,
      fit: fit,
      /* where the closed cover stands on the screen; the book must be closed */
      coverBox: function () { return right.querySelector(".bk-box").getBoundingClientRect(); }
    };
  };
})();

/* The book reader. NEXT.bookReader(element, { slug, onEnd }) puts an open book in the element.
   Needs pages.js. Returns { open(slug), play(), stop(), next(), prev() }.
   The two visible pages are always flat; a page only goes 3D while it is turning, so links and video keep working. */
(function () {
  "use strict";
  var NEXT = (window.NEXT = window.NEXT || {});
  var W = 440, H = 660;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  }

  NEXT.bookReader = function (host, opts) {
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");
    var book, views = [], v = 0, single = false, busy = false, playing = false, timer = 0, seen = true;

    host.classList.add("bk", "bk-reader");
    host.innerHTML =
      '<div class="bk-view" tabindex="0" role="group" aria-roledescription="book"><div class="bk-stage">' +
        '<div class="bk-spread"><div class="bk-slot bk-left"></div><div class="bk-slot bk-right"></div></div></div></div>' +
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

    function fill(box, i) {
      box.classList.toggle("is-empty", i == null);
      if (i == null) box.innerHTML = "";
      else NEXT.renderPage(box, book, i);
    }

    function frame(b) {
      var shift = single ? 0 : b[0] == null ? -W / 2 : b[1] == null ? W / 2 : 0;
      spread.style.transform = "translateX(" + shift + "px)";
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

    function go(t) {
      if (busy || t === v || t < 0 || t >= views.length) return;
      if (still.matches || Math.abs(t - v) !== 1 || !spread.animate) return show(t);
      var a = views[v], b = views[t], fwd = t > v;
      var leaf = el("div", "bk-leaf " + (fwd || single ? "is-fwd" : "is-back"));
      var front = el("div", "bk-face"), back = el("div", "bk-face bk-face--back");
      var from = 0, to = fwd ? -180 : 180;
      busy = true;
      /* in the page before filling, so long text can be measured */
      leaf.appendChild(front); leaf.appendChild(back); spread.appendChild(leaf);

      if (single) {
        /* one page on screen: it lifts off to the left, or comes back from there */
        fill(front, fwd ? a[1] : b[1]);
        back.classList.add("is-empty");
        if (fwd) fill(right, b[1]);
        else { from = -180; to = 0; }
      } else if (fwd) {
        fill(front, a[1]); fill(back, b[0]); fill(right, b[1]);
      } else {
        fill(front, a[0]); fill(back, b[1]); fill(left, b[0]);
      }
      frame(b);

      var anim = leaf.animate(
        [{ transform: "rotateY(" + from + "deg)" }, { transform: "rotateY(" + to + "deg)" }],
        { duration: 750, easing: "cubic-bezier(.45,.05,.25,1)", fill: "forwards" }
      );
      anim.onfinish = anim.oncancel = function () {
        show(t); leaf.remove(); busy = false;
      };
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
    function turn(d) { setPlaying(false); go(v + d); }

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
      var w = single ? W : W * 2;
      /* opts.vh: the most of the screen height the book may take */
      var s = Math.min(width / w, Math.max(360, window.innerHeight * (opts.vh || 0.8)) / H, 1.15);
      stage.style.width = w + "px";
      stage.style.transform = "scale(" + s + ")";
      stage.style.left = (width - w * s) / 2 + "px";
      view.style.height = H * s + "px";
      host.classList.toggle("is-single", single);
    }

    function open(slug) {
      var next = NEXT.bookPages(slug);
      if (!next) return false;
      book = next;
      busy = false;
      spread.querySelectorAll(".bk-leaf").forEach(function (n) { n.remove(); });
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

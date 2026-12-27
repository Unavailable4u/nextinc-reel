/* The library. The closed books stand side by side in a row that moves along by itself. Pointing at one draws it out of the
   row, and its neighbours make room, so it never has to jump in front of another. Picking it flies it to the middle and opens it, and the other books go to a pile at the side, from which any of them can be
   picked in turn. The cross shuts the open book and sends them all back to the row.

   A book is one box in the page for good. Where it is (in the row, in the pile, in the middle) is only a "pose", so it
   travels from one place to the next and is never swapped for another picture on the way. Once it has arrived in the middle
   the reader takes over, on exactly the same spot. */
(function () {
  "use strict";
  var NEXT = window.NEXT;
  var root = document.getElementById("library");
  if (!root) return;

  /* the closed book: its board in pixels, before scaling; how far away the eye is */
  var BW = 454, BH = 688, EYE = 1800;
  var STEP_MS = 3200, TIP = 74 * Math.PI / 180;

  var projects = NEXT.projects || [], n = projects.length;
  var scene = root.querySelector("[data-scene]"), holder = root.querySelector("[data-reader]");
  var shut = root.querySelector("[data-close]");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var front = 0, held = -1, over = -1, busy = false, raf = 0, rested = 0;
  /* stand-ins for books that are still on their way off one end of the row */
  var ghosts = [];

  var reader = NEXT.bookReader(holder, {
    flat: true,
    room: function () { return { width: holder.clientWidth, height: holder.clientHeight }; }
  });

  var books = projects.map(function (p, i) {
    var look = ((NEXT.books || {})[p.slug] || {}).spine || {};
    var node = document.createElement("div");
    node.className = "lb-book";
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", "Open " + p.title);
    node.tabIndex = 0;
    node.style.setProperty("--cloth", look.cloth || "#16120E");
    node.style.setProperty("--foil", look.ink || "#F5F0E6");
    node.style.setProperty("--t", look.thick || 72);
    node.innerHTML = '<i class="lb-back"></i><i class="lb-top"></i><i class="lb-bottom"></i><i class="lb-fore"></i>' +
      '<i class="lb-spine"><span></span></i><div class="lb-front">' + NEXT.bookCover(p.slug) + "</div>";
    node.querySelector(".lb-spine span").textContent = p.title;
    scene.appendChild(node);
    node.addEventListener("click", function () { pick(i); });
    node.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(i); }
    });
    node.addEventListener("pointerenter", function (ev) { if (ev.pointerType !== "touch") point(i); });
    node.addEventListener("pointerleave", function () { if (over === i) point(-1); });
    node.addEventListener("focus", function () { if (node.matches(":focus-visible")) point(i); });
    node.addEventListener("blur", function () { if (over === i) point(-1); });
    return { node: node, ink: node.querySelector(".lb-spine span"), thick: look.thick || 72, pose: null, anim: null };
  });

  /* ---- where a book stands ---- */

  function size() { return { w: scene.clientWidth, h: scene.clientHeight }; }
  function narrow() { return size().w < 900; }

  /* how many places from the book at the front, -2 to 2 with five books */
  function offset(i) {
    var d = ((i - front) % n + n) % n;
    return d > n / 2 ? d - n : d;
  }

  /* how far a turned book reaches to each side of its middle on the screen, and how much nearness enlarges it */
  function reach(p, thick) {
    var a = p.ry * Math.PI / 180, half = BW * p.s / 2, deep = thick * p.s, l = 0, r = 0, tall = 1;
    [[-half, 0], [half, 0], [-half, -deep], [half, -deep]].forEach(function (c) {
      var x = c[0] * Math.cos(a) + c[1] * Math.sin(a), z = c[1] * Math.cos(a) - c[0] * Math.sin(a) + p.z;
      var near = EYE / (EYE - z);
      l = Math.min(l, x * near);
      r = Math.max(r, x * near);
      tall = Math.max(tall, near);
    });
    return { l: -l, r: r, w: r - l, tall: tall };
  }

  /* a book d places from the front, before it is given its place from side to side */
  function upright(d, s) {
    var room = size();
    return d === 0
      ? { x: 0, y: room.h * 0.565, z: 150, rx: 0, ry: 9, rz: 0, s: s, o: 1 }
      : { x: 0, y: room.h * 0.555, z: 0, rx: 0, ry: 50, rz: 0, s: s, o: 1 };
  }

  /* The books are as large as the width and the height allow, and never overlap. On a narrow screen the outer ones
     run off the sides instead of all five shrinking. */
  function rowPlan() {
    /* the margin, and some of the gaps, are the room the others move into when one book is drawn out */
    var room = size(), margin = Math.max(12, room.w * 0.022);
    var tallest = Math.min(room.h * 0.73, room.h - 230) / BH;
    var s = tallest, list, gap, total, pass;
    function measure() {
      list = books.map(function (b, i) {
        var p = upright(offset(i), s);
        return { pose: p, reach: reach(p, b.thick) };
      });
      total = list.reduce(function (sum, q) { return sum + q.reach.w; }, 0);
    }
    for (pass = 0; pass < 3; pass++) {
      measure();
      var spare = room.w - 2 * margin - (n - 1) * 12;
      s = Math.min(tallest, s * spare / total);
    }
    s = Math.max(s, Math.min(room.h * 0.48 / BH, room.w * 0.5 / BW));
    measure();
    gap = Math.max(12, Math.min(BW * s * 0.14, (room.w - 2 * margin - total) / (n - 1)));

    /* out from the front book, one neighbour after another */
    var order = books.map(function (b, i) { return i; }).sort(function (i, j) { return offset(i) - offset(j); });
    var mid = order.indexOf(front), k, edge;
    list[front].pose.x = room.w / 2;
    for (k = mid + 1, edge = room.w / 2 + list[front].reach.r; k < n; k++) {
      list[order[k]].pose.x = edge + gap + list[order[k]].reach.l;
      edge += gap + list[order[k]].reach.w;
    }
    for (k = mid - 1, edge = room.w / 2 - list[front].reach.l; k >= 0; k--) {
      list[order[k]].pose.x = edge - gap - list[order[k]].reach.r;
      edge -= gap + list[order[k]].reach.w;
    }
    list.gap = gap;
    return list;
  }

  function rowPose(i) {
    var list = rowPlan(), p = list[i].pose;
    if (over < 0 || held >= 0) return p;
    /* the book pointed at comes forward and turns towards the reader; the others make room for it. It grows
       more on one side than the other, so it leans the other way to share that out evenly */
    var out = list[over].pose, was = list[over].reach;
    var drawn = { x: out.x, y: out.y - 18 * out.s, z: out.z + 100, rx: 0, ry: out.ry * 0.72, rz: 0, s: out.s, o: 1 };
    var grown = reach(drawn, books[over].thick);
    var left = Math.max(0, grown.l - was.l), right = Math.max(0, grown.r - was.r), room = (left + right) / 2;
    drawn.x -= (right - left) / 2;
    if (over === i) return drawn;
    /* the ones further off move less, closing up the gaps a little, so the outer books stay on the page */
    var from = offset(i) - offset(over);
    p.x += (from < 0 ? -1 : 1) * Math.max(0, room + 2 - (Math.abs(from) - 1) * (list.gap - 4));
    return p;
  }

  /* in the pile: lying down, spine to the front, the others' order kept from top to bottom */
  function pilePose(i) {
    var room = size(), small = narrow();
    var s = small ? Math.min(0.2, room.w / 2100) : room.w < 1200 ? 0.27 : 0.34;
    var floor = small ? room.h - 14 - BW * s / 2 * Math.cos(TIP) : room.h * 0.66;
    var y = floor, k;
    for (k = n - 1; k >= i; k--) if (k !== held) y -= books[k].thick * s * Math.sin(TIP) + 1;
    var p = { x: (small ? 14 : 30) + BH * s / 2, y: y, z: 0, rx: 74, ry: 0, rz: -90, s: s, o: 1 };
    if (over === i) { p.x += small ? 18 : 34; p.z += 40; }
    return p;
  }

  /* in the middle: exactly where the reader draws its closed book */
  function heldPose() {
    var box = reader.coverBox(), at = scene.getBoundingClientRect();
    return { x: box.left + box.width / 2 - at.left, y: box.top + box.height / 2 - at.top, z: 0, rx: 0, ry: 0, rz: 0, s: box.width / BW, o: 1 };
  }

  function depth(i) {
    if (held < 0) return over === i ? 40 : offset(i) === 0 ? 30 : 10 + offset(i);
    return 20 + n - i;
  }

  /* ---- movement ---- */

  function draw(b) {
    var p = b.pose;
    b.node.style.transform = "translate3d(" + (p.x - BW / 2).toFixed(2) + "px," + (p.y - BH / 2).toFixed(2) + "px,0) perspective(" + EYE +
      "px) translateZ(" + p.z.toFixed(2) + "px) rotateX(" + p.rx.toFixed(3) + "deg) rotateY(" + p.ry.toFixed(3) + "deg) rotateZ(" +
      p.rz.toFixed(3) + "deg) scale3d(" + p.s.toFixed(5) + "," + p.s.toFixed(5) + "," + p.s.toFixed(5) + ")";
    b.node.style.opacity = p.o;
    /* a spine seen almost edge on has no room for its title, which would only show as broken marks */
    b.ink.style.opacity = Math.max(0, Math.min(1, (Math.max(Math.abs(p.ry), Math.abs(p.rz)) - 10) / 14)).toFixed(2);
  }

  function between(a, b, k) {
    var out = {}, key;
    for (key in b) out[key] = a[key] + (b[key] - a[key]) * k;
    return out;
  }

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* drawing a book out: it starts to come forward at once, and turns a moment behind, as a hand would pull it */
  function drawOut(e, from, to, k) {
    var p = between(from, to, easeOut(k));
    p.ry = from.ry + (to.ry - from.ry) * ease(k);
    return p;
  }

  /* Sends a book to a pose from wherever it is now. o: ms, delay, lift (towards the reader, on the way), depth, path,
     done. A new order of front and back is taken half way, when the books are well apart. */
  function move(i, to, o) {
    var b = books[i];
    var ms = still.matches || !b.pose ? 0 : o.ms;
    if (!ms) {
      b.anim = null; b.pose = to; draw(b);
      b.node.style.zIndex = o.depth;
      if (o.done) o.done();
      return;
    }
    b.anim = { from: between(b.pose, b.pose, 0), to: to, start: performance.now() + (o.delay || 0), ms: ms,
      lift: o.lift || 0, depth: o.depth, path: o.path, done: o.done };
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    var moving = false, finished = [];
    raf = 0;
    books.concat(ghosts).forEach(function (b) {
      var a = b.anim;
      if (!a) return;
      var k = Math.max(0, Math.min(1, (now - a.start) / a.ms)), e = ease(k);
      b.pose = a.path ? a.path(e, a.from, a.to, k) : between(a.from, a.to, e);
      if (a.lift) b.pose.z += a.lift * Math.sin(Math.PI * e);
      if (k >= 0.5) b.node.style.zIndex = a.depth;
      draw(b);
      if (k < 1) { moving = true; return; }
      b.pose = a.to; b.anim = null;
      if (a.done) finished.push(a.done);
    });
    finished.forEach(function (done) { done(); });
    if (moving && !raf) raf = requestAnimationFrame(tick);
  }

  /* the path of a book coming in from beyond the edge; pointing at others does not disturb it */
  function enter(e, from, to) { return between(from, to, e); }

  /* The book that goes from one end of the row to the other leaves past one edge of the page while it comes in past
     the other, both at once and at the pace of its neighbours. It stays solid: a faded 3D book is drawn flat by the
     browser and loses its spine and page edges. A stand-in does the leaving, so the book itself can do the arriving. */
  function wrap(i, to, ms) {
    var b = books[i], from = b.pose, w = size().w, side = to.x > from.x ? -1 : 1;
    /* room for the shadow as well as the book */
    var was = reach(from, b.thick), will = reach(to, b.thick), pad = 70;
    var leaves = side < 0 ? from.x + was.r + pad : w - from.x + was.l + pad;
    var comes = side < 0 ? w - to.x + will.l + pad : to.x + will.r + pad;
    var far = Math.max(leaves, comes, will.w);
    var out = between(from, from, 0), start = between(to, to, 0);
    out.x += side * far;
    start.x -= side * far;

    var node = b.node.cloneNode(true);
    ["role", "tabindex", "aria-label"].forEach(function (a) { node.removeAttribute(a); });
    node.setAttribute("aria-hidden", "true");
    node.style.pointerEvents = "none";
    scene.appendChild(node);
    var ghost = { node: node, ink: node.querySelector(".lb-spine span"), pose: between(from, from, 0), anim: null };
    ghost.anim = { from: ghost.pose, to: out, start: performance.now(), ms: ms, lift: 0, depth: node.style.zIndex,
      done: function () { node.remove(); ghosts.splice(ghosts.indexOf(ghost), 1); } };
    ghosts.push(ghost);

    b.pose = start;
    draw(b);
    b.node.style.zIndex = depth(i);
    move(i, to, { ms: ms, depth: depth(i), path: enter });
  }

  function row(ms, o) {
    books.forEach(function (b, i) {
      var to = rowPose(i), place = offset(i);
      /* more than half the row away from where it last stood: it has gone off one end and belongs at the other */
      var wraps = ms && !still.matches && b.pose && b.pose.rz === 0 && place !== 0 && Math.abs(place - b.place) > n / 2;
      b.place = place;
      if (wraps) { wrap(i, to, ms); return; }
      move(i, to, { ms: ms, depth: depth(i), lift: o && o.lifted === i ? 160 : 0,
        done: o && o.done && i === front ? o.done : null });
    });
  }

  /* all but the held book go to the pile, the ones nearest the top first */
  function pile(ms, arriving) {
    var rank = 0;
    books.forEach(function (b, i) {
      if (i === held) return;
      move(i, pilePose(i), { ms: ms, delay: arriving ? rank++ * 50 : 0, depth: depth(i), lift: b.pose && b.pose.rz > -45 ? 90 : 0 });
    });
  }

  /* pointing at a book draws it out */
  function point(i) {
    var was = over;
    over = i;
    if (busy) return;
    if (held < 0) {
      books.forEach(function (b, k) {
        /* one that is coming in from beyond the edge finishes first */
        if (b.anim && b.anim.path === enter) return;
        move(k, rowPose(k), { ms: 520, depth: depth(k), path: drawOut });
      });
      return;
    }
    [was, i].forEach(function (k) {
      if (k < 0 || k === held) return;
      var b = books[k];
      /* a book that is on its way somewhere finishes the trip first */
      if (b.anim && b.anim.path !== drawOut) return;
      move(k, pilePose(k), { ms: 420, depth: depth(k), path: drawOut });
    });
  }

  /* ---- opening, changing and closing ---- */

  function hold(i) {
    books[i].node.classList.add("is-held");
    holder.classList.add("is-on");
  }

  /* the reader hands the closed book back to the box that was standing in for it */
  function letGo(i) {
    var b = books[i];
    b.anim = null;
    b.pose = heldPose();
    draw(b);
    b.node.classList.remove("is-held");
    b.node.style.zIndex = 60;
    holder.classList.remove("is-on");
  }

  function remember(slug) {
    try { history.replaceState(null, "", slug ? "#" + slug : location.pathname + location.search); } catch (e) {}
  }

  /* the chosen book flies to the middle and opens; the reader has it ready, out of sight, to know where "middle" is */
  function fetch(i, ms) {
    held = i;
    over = -1;
    reader.open(projects[i].slug);
    move(i, heldPose(), {
      ms: ms, lift: 220, depth: 60,
      done: function () {
        hold(i);
        busy = false;
        setTimeout(function () {
          if (held !== i || busy) return;
          reader.next();
          holder.querySelector(".bk-view").focus({ preventScroll: true });
        }, still.matches ? 0 : 90);
      }
    });
    books[i].node.style.zIndex = 60;
    remember(projects[i].slug);
  }

  function pick(i) {
    if (busy || i === held) return;
    busy = true;
    if (held < 0) {
      root.classList.add("is-open");
      fetch(i, 950);
      pile(800, true);
      return;
    }
    var was = held;
    over = -1;
    reader.close(function () {
      letGo(was);
      fetch(i, 950);
      pile(850);
    });
  }

  function close() {
    if (busy || held < 0) return;
    busy = true;
    var was = held;
    reader.close(function () {
      letGo(was);
      held = -1;
      over = -1;
      front = was;
      root.classList.remove("is-open");
      remember(null);
      rested = performance.now();
      row(950, { lifted: was, done: function () { busy = false; books[was].node.focus({ preventScroll: true }); } });
    });
  }

  function step(d) {
    if (busy || held >= 0) return;
    front = (front + d + n) % n;
    over = -1;
    rested = performance.now();
    row(850);
  }

  shut.addEventListener("click", close);
  document.addEventListener("keydown", function (ev) {
    if (document.querySelector("dialog[open]")) return;
    if (ev.key === "Escape" && held >= 0) close();
    else if (held < 0 && ev.key === "ArrowRight") step(1);
    else if (held < 0 && ev.key === "ArrowLeft") step(-1);
  });

  /* a swipe moves the row along */
  var startX = null, swiped = false;
  scene.addEventListener("pointerdown", function (ev) { startX = ev.clientX; swiped = false; });
  scene.addEventListener("pointercancel", function () { startX = null; });
  scene.addEventListener("pointerup", function (ev) {
    if (startX == null) return;
    var dx = ev.clientX - startX;
    startX = null;
    if (held < 0 && Math.abs(dx) > 40) { swiped = true; step(dx < 0 ? 1 : -1); }
  });
  scene.addEventListener("click", function (ev) {
    if (swiped) { swiped = false; ev.stopPropagation(); }
  }, true);

  setInterval(function () {
    var looking = document.activeElement && document.activeElement.classList.contains("lb-book") && document.activeElement.matches(":focus-visible");
    if (held >= 0 || busy || over >= 0 || looking || still.matches || document.hidden || performance.now() - rested < STEP_MS) return;
    step(1);
  }, STEP_MS);

  function settle() {
    if (held < 0) row(0);
    else { reader.fit(); if (!busy) pile(0); }
  }
  window.addEventListener("resize", settle);

  rested = performance.now();
  row(0);

  /* a link to one book opens it straight away */
  var wanted = projects.map(function (p) { return p.slug; }).indexOf(location.hash.slice(1));
  if (wanted > -1) {
    front = held = wanted;
    root.classList.add("is-open");
    reader.open(projects[wanted].slug);
    books[wanted].pose = heldPose();
    draw(books[wanted]);
    hold(wanted);
    pile(0);
    NEXT.bookFonts().then(function () { if (held === wanted && !busy) reader.next(); });
  } else {
    /* set the books' pages while the row is on show, so that the first one to be picked opens without a pause */
    NEXT.bookFonts().then(function () {
      projects.forEach(function (p, i) { setTimeout(function () { if (held < 0 && !busy) NEXT.bookPages(p.slug); }, 500 + i * 250); });
    });
  }
})();

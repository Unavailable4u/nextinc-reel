# Project library: patch-by-patch guide (nextinc-reel)

Seven patches add a `library/` folder to **nextinc-reel**: a shelf of project books that open one after another, page turning and swiping, film playback inside the book, a PDF download, and the book shown beside a project's figures. The film code stays as it is, apart from one new still composition used to export covers.

`library/` is plain HTML, CSS and JavaScript, laid out like the website, so it can be copied into **nextinc** later.

## Before you start

You need Node 20 or newer and this layout:

```
work/
  nextinc/            the website (the facts come from here)
  nextinc-reel/       where you apply the patches
  library-patches/    this folder
```

```
cd work/nextinc-reel
git pull
git checkout -b library
npm ci
```

Run every command below from `nextinc-reel`. After each patch, do its check, then commit:

```
git add -A
git commit -m "library 01: sync and server"
```

If a patch does not apply, stop there. `git apply` changes nothing when it fails. Send me the error.

---

## Patch 01: data sync and local server

```
git apply --ignore-whitespace ../library-patches/01-sync-and-server.patch
npm run lib:sync
```

`lib:sync` copies the website's data, fonts and images, plus the screenshots in `public/screens/`, into `library/`.

**Check:** it reports about 52 files copied, and `library/assets/data/projects.js` exists.

Never edit the copied files. Change them in `nextinc` and run `lib:sync` again.

## Patch 02: book pages

```
git apply --ignore-whitespace ../library-patches/02-book-pages.patch
```

Adds the page builder, the page styles and `library/assets/data/books.js`. Each book holds:

1. Front cover and title page
2. About the project
3. Where it stands (status, year, category, outcome, links)
4. Progress (only if you fill it in)
5. Brief, approach and extra sections
6. One page per figure
7. One page per film
8. Back cover

A page with no data is left out.

**Check:** nothing to see yet. The next patch displays the pages.

## Patch 03: the reader

```
git apply --ignore-whitespace ../library-patches/03-reader.patch
```

Adds page turning (buttons, click, swipe, arrow keys), auto-play, enlarging a figure, and playing a film inside the page. Narrow screens show one page at a time.

**Check:** nothing to see yet.

## Patch 04: the library shelf

```
git apply --ignore-whitespace ../library-patches/04-library-shelf.patch
npm run lib:serve
```

Open http://localhost:4600. Leave this running in its own terminal.

**Check:**
- The first book opens and turns by itself, then the next book is picked.
- Clicking any page or button stops the tour. **Play** starts it again.
- Clicking a spine on the shelf opens that book.
- On a film page, **Play film** plays inside the book.

Covers are plain for now, and **Download PDF** does not work until patch 06.

## Patch 05: the painted covers

```
git apply --ignore-whitespace ../library-patches/05-painted-covers.patch
npm run typecheck
npm test
npm run lib:covers
```

This renders the covers your film already paints into `library/assets/books/covers/`. The first run may download Remotion's browser.

**Check:** 8 `.webp` files. Reload the page: Mini Me, SPHEREx, MiniLocker and Immersive have their film covers. ToolForge keeps a plain drawn cover, because the reel has no painter for it.

The covers read `src/data/site-snapshot.json`. If a title or summary changed on the website, run `npm run sync` first.

## Patch 06: PDF download

```
git apply --ignore-whitespace ../library-patches/06-pdf-download.patch
npm install --save-dev playwright@1.63.0
npx playwright install chromium
npm run lib:pdf
```

**Check:** five PDFs in `library/assets/books/pdf/` (about 1 to 6.5 MB each). **Download PDF** now saves the open book. Pages match the screen, links are clickable, and film pages link to YouTube.

The PDFs are files made in advance. **Run `npm run lib:pdf` again after any change to a book.**

## Patch 07: the book beside the figures

```
git apply --ignore-whitespace ../library-patches/07-beside-figures.patch
```

**Check:** open http://localhost:4600/project.html?p=toolforge. The figures are on the left and the book stays beside them as you scroll. On a phone, the book comes first. Projects without figures show the book alone.

This page is a stand-in for the website's project page, so you can judge the layout.

---

## Make it yours

Everything here is in `library/assets/data/books.js`.

**Current condition of a project.** Add this inside its entry. These are sample words, so replace them with what is true today:

```js
progress: { asOf: "Dec 2026", done: ["..."], now: ["..."], next: ["..."] },
```

**More figures.** Put the image in `library/assets/books/shots/<slug>/` and add it to `figures`:

```js
figures: [{ src: "assets/books/shots/minilocker/session.webp", alt: "What the picture shows", caption: "Short caption" }]
```

**A new project.** Add it to the website's `projects.js`, then run `lib:sync` and `lib:pdf`. It appears on the shelf by itself. Add a `spine` colour in `books.js` if you like.

**Speed and size.** Seconds per page are the numbers passed to `text(...)` and `add(...)` in `pages.js`. The book's height on screen is `vh` in `library.js`.

## Look at these before you say yes

- **Mini Me captions** are the drafts from `src/config/bookText.ts`. Confirm each screenshot shows a feature that is really available.
- **Mini Me cover image and film poster** are replaced by screenshots, following your reel's rule about the `minime.app` address.
- **MiniLocker** has no screenshots in the reel repo, so it has only its cover image and film.
- **Page turns** are flat sheets. They do not curl like the pages in your film.
- **Test on your devices.** I tested in Chromium at desktop and phone sizes, not in Safari or on a real phone. YouTube was blocked in my tests, so press play and watch one film through.

## When you like it

Do not copy it into `nextinc` by hand yet. Ask for the website patch. It needs to add the site's header and footer to the library page, mount the book in `assets/js/pages/work.js` and `project.html`, and pass the site's `npm run check`.

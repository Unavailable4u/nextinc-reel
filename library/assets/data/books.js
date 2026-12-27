/* BOOK EXTRAS. Everything else in a book comes from projects.js, films.js and team.js.
   Per project slug, all optional:
     spine      { cloth, ink, thick }  colours of the spine on the shelf and of the drawn cover; how thick the book is (px)
     painted    true                this book has covers made by `npm run lib:covers`
     skipCover  true                do not print the project's cover.webp as a figure
     figures    [{ src, alt, caption }]   added after the project's own gallery
     posters    { filmId: src }     use this picture instead of the film's poster
     progress   { asOf: "Dec 2026", done: [], now: [], next: [] }   the "Where it stands" page.
                Write only what is true today. Without it the page shows the status and outcome.   */
window.NEXT = window.NEXT || {};
(function () {
  var shot = function (slug, file, caption) { return { src: "assets/books/shots/" + slug + "/" + file, alt: caption, caption: caption }; };
  NEXT.books = {
    "mini-me": {
      painted: true,
      spine: { cloth: "#0D0D0D", ink: "#E9E2D4", thick: 104 },
      skipCover: true,
      posters: { "mini-me-chat-film": "assets/books/shots/mini-me/01-chat.png" },
      figures: [
        shot("mini-me", "01-chat.png", "A task in Chat, with agents at work"),
        shot("mini-me", "02-notebooks.png", "Notebooks: a mind map of one topic"),
        shot("mini-me", "03-research.png", "Research: sources found for a question"),
        shot("mini-me", "04-plan-architecture.png", "Plan: an architecture diagram of a project"),
        shot("mini-me", "05-plan-blueprint.png", "Plan: a rough 3D layout of the parts"),
        shot("mini-me", "06-build.png", "Build: a code editor beside the chat")
      ]
    },
    "spherex-blink": { painted: true, spine: { cloth: "#24307A", ink: "#E8B04A", thick: 86 } },
    "minilocker": { painted: true, spine: { cloth: "#DABD9B", ink: "#16120E", thick: 92 } },
    "toolforge": {
      spine: { cloth: "#C58A1E", ink: "#16120E", thick: 78 },
      emblem: "assets/books/shots/toolforge/logo.svg",
      line: "Agents that build their own tools."
    },
    "next-inc-immersive": {
      painted: true,
      spine: { cloth: "#7D0A1D", ink: "#F5F0E6", thick: 80 },
      figures: [
        shot("next-inc-immersive", "01-hero.webp", "The hero scene: four project cubes"),
        shot("next-inc-immersive", "02-globe.webp", "The globe scene of the build"),
        shot("next-inc-immersive", "03-intro.webp", "The opening headline and intro text")
      ]
    }
  };
})();

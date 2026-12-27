/* The Next Inc. Immersive book. Its sources are the project's own data, the screenshots and the source of the build.
   The block types are listed in assets/js/books/flow.js. */
window.NEXT = window.NEXT || {};
NEXT.content = NEXT.content || {};
(function () {
  var S = "assets/books/shots/next-inc-immersive/";
  NEXT.content["next-inc-immersive"] = {
    title: "Next Inc. Immersive",
    subtitle: "A showcase build of our website for 3D and high-graphics animation.",
    chapters: [
      {
        title: "A website as a stage",
        blocks: [
          "Most websites are pages. This one is a stage. Next Inc. Immersive is a showcase build of our website, made to find out how far 3D and high-graphics animation can go in an ordinary browser tab.",
          "It is important to say what it is not. It is **not our production site**. It is a prototype: a place to try lighting, glass, particles and motion at full strength, without the restraint that a working company site asks for.",
          "It tells the same story the company tells: an innovation lab and full-stack technology partner that bridges research and practical application, in web and app development, enterprise software and AI. What changes is how the story is shown.",
          { fig: S + "03-intro.webp", w: 1822, h: 688, cap: "The opening headline, set over a moving field of particles." },
          { h: "What is in it" },
          { ul: [
            "A loading screen that becomes the first scene.",
            "A hero with a living 3D backdrop and glass cards for the languages we work in.",
            "A globe you can look around.",
            "Four product cubes on a reflective floor.",
            "A constellation of agents around the MiniMe mark.",
            "Glass panels for the founders, joined to the contact form by moving threads."
          ] }
        ]
      },
      {
        title: "The opening",
        blocks: [
          "The first seconds matter, because a 3D scene takes a moment to start. A plain spinner would waste that moment. Instead the loading screen is see-through: the hero's scene is already running underneath it, and what you watch while waiting is the very scene that becomes the background a moment later.",
          "Only the loader's own mark and progress rail fade away. The scene never moves or restarts, so there is no jump between waiting and arriving.",
          "The site counts itself ready when all of these are true:",
          { ul: [
            "The 3D layer has compiled and painted a real first frame.",
            "The page's images and other files have had their chance to load.",
            "The fonts have arrived, so headings do not shift afterwards.",
            "A short minimum time has passed, so that the opening is seen and does not merely flash by."
          ] },
          "A safety timer opens the site after six seconds whatever happens, so that a slow connection or a browser without 3D can never trap a visitor behind the loader.",
          { h: "One backdrop for the whole page" },
          "A single fixed 3D canvas sits behind every section. At the top it shows the full hero scene of streams, a core and orbiting rings. As you scroll it blends into a quiet haze with dust and soft points of light. It is mounted once and never rebuilt, and only one of its two layers is running at any time."
        ]
      },
      {
        title: "Glass",
        blocks: [
          "The material that gives the site its character is glass: real refraction, so that what is behind a card bends as you look through it.",
          "The languages we build with, Solidity, Elixir, PHP, Python, TypeScript and Rust, are shown as glass slabs, each with a flat painting behind it. One shared canvas renders all of them, which is far cheaper than giving every card its own. The same rig is used again for the founders and for the cards around the globe.",
          "Using real glass has a price. It is one of the heavier things a browser can be asked to draw, which is why the site shares canvases, draws artwork once, and wakes a scene only when it is close to being seen.",
          { fig: S + "01-hero.webp", w: 1820, h: 925, cap: "The four product cubes on their reflective floor, with MiniMe among them." }
        ]
      },
      {
        title: "Four cubes",
        blocks: [
          "Under the headline **Building what comes next** stand four cubes, one for each thing we make. Every cube is a dark metal frame with glowing screens set into the two faces you can see and a raised icon on top.",
          { terms: [
            ["Web and App Studio", "Interfaces that ship."],
            ["Enterprise SaaS", "Platforms that scale."],
            ["AI and LLM Lab", "From research to production."],
            ["MiniMe", "Our flagship app."]
          ] },
          "None of the screens is a picture file. The code, terminal, chart, network and wave artwork is drawn by the program onto canvases and then wrapped onto the faces. Changing a product's name, colour or artwork means editing a short list.",
          "A narrow camera gives the scene a nearly isometric look, while still letting the floor reflect with the right depth."
        ]
      },
      {
        title: "The globe",
        blocks: [
          "A globe shows the idea of a company working across places. It turns, draws routes between cities and pins labels to the ones that matter, fading each label out as its point goes round to the far side.",
          { fig: S + "02-globe.webp", w: 1041, h: 925, cap: "The globe scene, with a labelled location." },
          "Beside it, glass cards count up figures as they come into view. In this build those figures are there to show the effect and should not be read as measurements.",
          "The company's two real hubs are in Pennsylvania, in the United States, and in Rajshahi, Bangladesh."
        ]
      },
      {
        title: "The MiniMe constellation",
        blocks: [
          "The flagship gets a section of its own. The idea is that MiniMe is many agents connected together, so its mark sits inside a turning seal with a small network of agents wired into it. Packets of light travel along the links.",
          "Three of the agents stand for three qualities. Point at one, or at its node, and it lights up, its traffic speeds up and its description appears. Left alone, the section goes round them by itself.",
          { terms: [
            ["Fast execution", "Agents split the work between them and run it in parallel."],
            ["Detailed results", "Every step is traced, so you can see how each answer was reached."],
            ["Customizable", "Shape the agents, tools and workflow around how your team builds."]
          ] },
          "The button reads **Coming Soon**, which is where the product stands. MiniMe has a book of its own on this shelf."
        ]
      },
      {
        title: "How it is built",
        blocks: [
          { table: { head: ["Part", "What it does"], rows: [
            ["React", "Builds the page from components."],
            ["Vite", "Runs and packages the project."],
            ["Three.js with react-three-fiber", "Draws the 3D scenes."],
            ["drei and postprocessing", "Glass material and finishing effects."],
            ["react-globe.gl", "The globe."],
            ["tsParticles", "Particle effects."],
            ["Tailwind CSS", "Layout and styling."]
          ] } },
          "Much of the craft is in not drawing things. A scene is prepared as it approaches the screen and rests when it has gone. Text that decodes itself from random characters does so once. Stars are placed by a fixed formula, so they never jump between redraws.",
          { h: "Respecting the visitor" },
          "Not everyone wants motion. Where a visitor has asked their system to reduce it, the site calms down: the backdrop, the cubes, the cards and the founders' panels all check for that setting, and decoding text simply appears.",
          "A browser that cannot draw the 3D layer still gets a readable page, with ordinary pictures where the glass would be."
        ]
      },
      {
        title: "What we take from it",
        blocks: [
          "A showcase exists to be pushed too far. It lets us learn what a browser can carry, what costs too much on a modest machine and which effects help a visitor understand something and which only decorate.",
          "The lessons travel back into the work we do for real sites, where speed, clarity and ease of use come before spectacle.",
          "Some of its words and figures are still placeholders, as is normal for a study in motion. Read it for the craft, and use the production site for facts.",
          { links: [["The live build", "https://next-in-c.onrender.com/"], ["Source code", "https://github.com/shaikh-dotcom/Next-In-C"], ["Our website", "https://www.wearenext.tech"]] }
        ]
      }
    ]
  };
})();

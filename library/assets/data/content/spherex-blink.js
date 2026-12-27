/* The SPHEREx Blink Comparator book. Its sources are the repository's README, its pitch notes and the app itself.
   The block types are listed in assets/js/books/flow.js. */
window.NEXT = window.NEXT || {};
NEXT.content = NEXT.content || {};
(function () {
  var S = "assets/books/shots/spherex-blink/", G = "assets/img/projects/spherex-blink/";
  NEXT.content["spherex-blink"] = {
    title: "SPHEREx Blink Comparator",
    subtitle: "Real infrared images of the sky, blinked so that whatever moves jumps out.",
    films: { "spherex-film": { provider: "youtube", src: "foJBp059uTk", title: "SPHEREx Blink Comparator on film",
      sub: "Looking for what moves", poster: S + "01-comparator.webp" } },
    chapters: [
      {
        title: "Looking for what moves",
        blocks: [
          "In 1930 Clyde Tombaugh found Pluto by looking at two photographs of the same patch of sky, taken days apart, and flipping quickly between them. The stars stayed where they were. One faint dot jumped. The instrument that does the flipping is called a blink comparator, and this project is one, in a web browser, for a new set of pictures.",
          "The pictures come from SPHEREx, a NASA space telescope that maps the whole sky in infrared light, in 102 colours, once every six months. That is far more than anyone could check by hand, and the sky is full of things that move, from asteroids to, perhaps, a planet nobody has seen.",
          "We built the comparator for the NASA Space Apps 2026 challenge **Planet X and SPHEREx**. It shows real SPHEREx images of one patch of sky on different dates, so that anything that moves stands out. Then it helps you decide what moved, and how far away it is.",
          { fig: S + "01-comparator.webp", w: 1200, h: 750, cap: "The comparator on the Pallas field. Detectors and blink controls on the left, the sky in the middle, what you have clicked on the right." },
          { quote: "It finds candidates. It never claims a discovery." },
          { film: "spherex-film" }
        ]
      },
      {
        title: "What the challenge asked",
        blocks: [
          "The challenge set out four things that a tool should do. Each became part of the app.",
          { terms: [
            ["Comparison across dates", "Blink two frames at 1 to 5 times a second, or lay them over each other in amber and cyan. A time bar crossfades between frames, a **Best pair** button picks frames days apart that share a wide footprint and have similar wavelengths, and a switcher moves between survey passes six months apart."],
            ["Moving between colours", "Each field has a plate for every detector it carries, from two to six of them, marked with its range of wavelengths and number of frames. Every frame is labelled with its wavelength, and the app warns when two frames differ too much in colour to compare their brightness."],
            ["Data you can touch", "Click a source and it snaps to the centre of the light. The app shows its position in several coordinate systems, its pixel, band, wavelength, time and brightness, and runs a mover check."],
            ["Flags from the public", "Mark a source as a possible asteroid, comet or planet, with a note. The flag is checked against the known object, listed, shown as a pin and can be exported."]
          ] },
          "Around those four we added what the Planet X theme called for: a map of the whole sky showing where the field lies, a view of the Solar System from above, comparison pictures from three older sky surveys, and a small laboratory for distant planets."
        ]
      },
      {
        title: "Using it",
        blocks: [
          "Open the site and press **Tour**: the app walks through the whole idea in about a minute. After that, the work goes like this.",
          { steps: [
            ["Choose a field", "Twenty real fields and one practice field are in the menu. The Pallas field is the cleanest place to start."],
            ["Blink", "Press Space. Stars stay put; a mover hops between two places."],
            ["Overlay", "Press O. The earlier frame turns amber and the later one cyan, so a mover splits into a coloured pair."],
            ["Hunt blind", "Untick **Known objects** to hide the labels, and look for yourself."],
            ["Inspect", "Click the thing that jumped. The mover check says whether it stays put in the other frames."],
            ["Flag", "Send it to the list. The app tells you whether it matches the known object."]
          ] },
          { fig: S + "02-overlay.webp", w: 644, h: 650, cap: "The overlay view: frame A in amber, frame B in cyan. A star is white where the two agree." },
          { h: "Keys and gestures" },
          { table: { head: ["Do this", "To"], rows: [
            ["Space", "blink"],
            ["O", "overlay the two frames"],
            ["B", "use the frame on screen as frame B"],
            ["X", "swap A and B"],
            ["Arrow keys", "step through time"],
            ["Scroll, pinch, + and -", "zoom"],
            ["Double click", "zoom in"],
            ["Click", "inspect a point"]
          ] } },
          "**Copy link** reopens exactly the same field, band and pair of frames, which makes it easy to show someone what you saw. **Save image** writes a picture with its caption and credits."
        ]
      },
      {
        title: "Reading a source",
        blocks: [
          "A click does more than report a pixel. It finds the centre of the light nearby, then reads out where that is on the sky, in right ascension and declination written both ways, and in galactic and ecliptic coordinates. It gives the pixel, the detector, the wavelength at that exact pixel, the time of the frame and the intensity.",
          "Then it looks in the other frames. A star is still there. A moving object is gone from that spot. This is the **mover check**, and it is careful about the two things that most often fool a hunter.",
          { ul: [
            "**Cosmic rays.** A single particle hitting the detector leaves a small, hard blob that appears once. A real source has a soft halo. The app says “could be a cosmic ray” instead of calling it a mover.",
            "**Colour.** Frames in one band are taken at slightly different wavelengths, so a source can change brightness without changing at all. Judge a mover by its position, not its brightness."
          ] },
          "Wavelength changes across each detector, so a single band is not a single colour. The data pipeline stores a small fitted plane for every frame, which gives the wavelength at any pixel you click."
        ]
      },
      {
        title: "Is it really there?",
        blocks: [
          "It is easy to draw a marker where an asteroid should be. It is another matter to show that the pixels agree. So the project includes a script, `verify_target.py`, that goes through every frame and looks for a real source at the position the orbit predicts.",
          { stats: [["148", "of 150 frames across 16 asteroid fields contain the object"], ["13/13", "frames for Pallas"], ["0.57", "pixel rms offset for Pallas, 3.5 arcseconds"]] },
          "For Pallas the object is found in all thirteen frames, and in all thirteen it is gone from that pixel in the others. That scatter of 0.57 pixel is not thrown away: it becomes the error bar the tool uses when it estimates a distance.",
          { fig: S + "03-reality-check.webp", w: 454, h: 837, cap: "The Context tab shows the check for the field you are looking at." },
          "The stricter test, that the source is also gone from that pixel elsewhere, passes in 107 of the 150 frames. That number needs explaining. Juno, Hebe, Hygiea and Massalia move only about 2 to 11 pixels during their windows, so they cannot pass it. Ceres passes none of its 8, although it moves a long way, and we have not yet explained why. We would rather say so than leave it out."
        ]
      },
      {
        title: "The Planet X lab",
        blocks: [
          "A body far beyond Neptune is very nearly still. But we are not. The Earth moves round the Sun, so a distant object appears to shift against the stars, in the same way that a nearby tree moves against the hills when you walk. That shift, called parallax, says how far away it is.",
          "The app computes it exactly from the Earth's orbit, not from an approximation. Choose a distance, and it shows how far a body there would appear to move in the field you are looking at.",
          { fig: S + "04-planet-x-lab.webp", w: 1170, h: 892, cap: "A simulated body at 500 AU: a few pixels of shift in one week, and far more six months later." },
          "In the Pallas field, a body at 500 times the Earth's distance from the Sun would move 21.5 arcseconds, about 3.5 pixels, over six and a half days. With a second pass six months later it would have moved 782 arcseconds, about 127 pixels, 36 times as much. That is why the challenge compares pictures six months apart.",
          { h: "Measuring a mover" },
          "Mark the object in one frame as A, step through time, and mark it again as B. The lab turns the two positions into a rate of motion and a range of distances, with honest error bars, and says whether the direction of the motion is the one parallax would give.",
          "The limits of this are part of the answer. The error bar assumes a bright source, and faint ones scatter more. It assumes the body's own motion is small, which is true beyond about 100 AU. An asteroid like Pallas moves 28 arcseconds an hour, far too fast to be anything but close.",
          { fig: S + "05-solar-system.webp", w: 644, h: 650, cap: "The Solar System from above, with the direction in which the current field lies." },
          { h: "What a real detection would look like" },
          "Two survey passes six months apart. A faint source that is absent from the same pixel in the other pass. A displacement that is small, in the direction parallax predicts, and consistent with one distance between about a hundred and a few thousand AU. It would be flagged as a **planet candidate**, exported and followed up with deeper imaging. It would never be announced from one tool."
        ]
      },
      {
        title: "Frames from two detectors",
        blocks: [
          "The plates below show what the raw material looks like before any blinking. Each strip is one field through one detector, a frame for each date.",
          { fig: G + "astraea-d3-epochs.webp", w: 2700, h: 1380, cap: "Seven dates of the field of the asteroid Astraea through detector D3, 28 to 31 July 2025." },
          "Side by side, the frames look the same. That is the difficulty, and it is also why blinking works so well: the eye is poor at comparing two pictures side by side and very good at noticing a change in one place.",
          { fig: G + "astraea-d6-epochs.webp", w: 2700, h: 692, cap: "The same field through detector D6, which sees longer wavelengths." },
          "Each detector sees a different range of wavelengths. The same star can be bright in one and faint in the next, which is why the app compares dates within a band and warns you across bands."
        ]
      },
      {
        title: "From telescope to browser",
        blocks: [
          "The app is made of static files. All the hard work is done beforehand by a short set of Python scripts, which turn SPHEREx data from NASA's infrared archive into small pictures that line up exactly.",
          { steps: [
            ["Find a target", "`find_target.py` looks for a moving object that SPHEREx actually imaged. The telescope points about 90 degrees from the Sun, so an asteroid is covered only near quadrature."],
            ["Download cutouts", "`download_cutouts.py` fetches a square of sky from each exposure, 1.45 times larger than needed, so that rotating it leaves no empty corners."],
            ["Build tiles", "`fits_to_png.py` reprojects every frame onto one sky grid per field, north up and east left, and stretches each band with one shared range so that blinking does not flicker."],
            ["Add the sky around it", "Planet positions, the Earth's motion and reference pictures from older surveys."],
            ["Verify", "`verify_target.py` checks that the known object is really in the pixels."]
          ] },
          "`build_field.py` runs the whole chain, so adding another field is one command.",
          { h: "What each field produces" },
          { table: { head: ["File", "What it is"], rows: [
            ["`<band>/<frame>.png`", "An 8-bit greyscale tile, the same size and grid as every other in the field."],
            ["`wcs.json`", "The sky grid shared by the tiles, from pixel to coordinates."],
            ["`manifest.json`", "Every frame: date, detector, wavelength, stretch and background."],
            ["`previews/`", "Contact sheets and blinking GIFs, to check a field by eye."]
          ] } },
          "Without access to the archive, `make_synthetic.py` makes fake data with planted movers and two passes 90 days apart. It is also how the practice field was made, and the app labels it **simulated** in the menu, in a banner and on any picture you save."
        ]
      },
      {
        title: "Testing and running",
        blocks: [
          "A tool that reports positions has to be right about them, so the arithmetic is tested against independent references: the sky coordinates against the astropy library, and the parallax against a separately written integral of the Earth's reflex motion. The export of flags is tested too.",
          "A second suite drives a real browser through more than thirty checks: blinking, the Space bar, the overlay, the mover check, flags, the Planet X lab and the tour.",
          { code: ["node tests/run.js", "cd tests/e2e && npm i && node e2e.js", "python data-prep/verify_target.py --region pallas"] },
          "To run the app on your own machine, serve the `web` folder over HTTP and open it. It cannot be opened straight from the disk, because browsers block it from reading its own files that way.",
          { code: ["cd web", "python -m http.server 8000"] },
          { h: "Sharing flags" },
          "By default your flags stay in your own browser, and the panel says so. Connect a free Firebase project and they are shared between visitors, under rules that stop anyone editing or deleting what others sent. Either way they export to CSV or JSON for follow-up."
        ]
      },
      {
        title: "Honest limits",
        blocks: [
          "This is a prototype and not a discovery tool. It helps a person look, and it is careful about what it says.",
          { ul: [
            "Twenty-one fields are shipped, twenty real and one simulated. That is a sample of the sky and not the survey.",
            "The real fields hold 219 frames. Sixteen are asteroid fields spanning a few days to two weeks. Only the Pallas patch has a six-month baseline over three passes: April 2025, October 2025 and April 2026.",
            "The north and south ecliptic poles and the Galactic centre have two passes but only two to four frames.",
            "Each field keeps two to six of the telescope's six detectors, so you see only a handful of its 102 colours.",
            "Intensities come from 8-bit tiles and are approximate. Saturated centres are marked as lower limits.",
            "The newer Quick Release 3 data of September 2026 is not used yet."
          ] },
          "Those limits also point to what comes next: more fields, more passes and the newer data. The pipeline and the app are ready for a second pass wherever one exists; the pass switcher appears by itself.",
          { h: "Data and thanks" },
          "The images come from the NASA/IPAC Infrared Science Archive, SPHEREx Quick Release 2 (DOI 10.26131/IRSA652). The app carries the acknowledgement the archive asks for. Other data are from DSS2, 2MASS and WISE; the positions of bodies come from JPL Horizons and astropy.",
          "The interface is set in Computer Modern, the typeface of scientific papers, and laid out like a figure in one: rulers, a compass and scale bar, a live caption and numbered sections.",
          { h: "A few words used here" },
          { terms: [
            ["Parallax", "The apparent shift of a nearby thing against far ones when the observer moves."],
            ["Astronomical unit (AU)", "The distance from the Earth to the Sun."],
            ["Arcsecond", "One 3,600th of a degree."],
            ["Quadrature", "A direction about 90 degrees from the Sun, as seen from the Earth."]
          ] },
          { links: [["The live app", "https://spherex-blink-web.vercel.app/"], ["Source code", "https://github.com/Unavailable4u/spherex-blink"]] }
        ]
      }
    ]
  };
})();

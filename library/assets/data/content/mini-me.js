/* The MiniMe book. Its source is the MiniMe slide deck and the product screenshots. MiniMe is still being built, so the book
   says what it is and what can be shown today, and leaves the rest out. The block types are listed in assets/js/books/flow.js. */
window.NEXT = window.NEXT || {};
NEXT.content = NEXT.content || {};
(function () {
  var S = "assets/books/shots/mini-me/";
  NEXT.content["mini-me"] = {
    title: "MiniMe",
    subtitle: "From a rough idea to a finished build. One AI workspace, start to finish.",
    films: { "mini-me-chat-film": { title: "MiniMe: the Chat tab", bookPoster: S + "01-chat.png" } },
    chapters: [
      {
        title: "Before you begin",
        blocks: [
          "MiniMe is a personal AI workspace built around chat. You describe what you want to make, and the same workspace carries it through research, planning, building, testing and launch. It is the flagship product of Next Inc.",
          "It is also still being built. MiniMe has not launched, and nothing in these pages is a count of users or a record of sales. What you will read is what the product is for, how it is put together, and what it can show on screen today. Some things we are keeping back until they are ready.",
          "The screens in this book are from the built product. Where a chapter walks through an example, it is a real one: a drone project asked for in one sentence, and a small battery-powered monitor that watches the moisture in a plant's soil.",
          { h: "What this book covers" },
          { ul: [
            "The problem that started the project.",
            "The four steps from an idea to something shipped.",
            "Each working tab: Chat, Notebooks, Research, Plan, Build, Test and Growth.",
            "How a request finds its way to the right amount of effort.",
            "Who it is for, who is building it, and where it stands."
          ] }
        ]
      },
      {
        title: "A chat answers once",
        blocks: [
          "A chat assistant is very good at the first answer. Ask it for an advanced self-controlled drone, with a 3D model, a full guide and the wiring, and a good answer comes back in one go: an overview, a choice of six rotors, a table that names the flight controller, the companion computer, the camera and the battery, and a promise of the hardware guide to follow.",
          { fig: S + "01-chat.png", w: 1857, h: 971, cap: "A real prompt and a real answer in the Chat tab, with the specialists that worked on it listed beside the conversation." },
          "The answer is good. The project is not done. A project takes months, and after the first answer there is still all of this to do:",
          { steps: [
            ["Research", "Find the parts, and find out what has been built before."],
            ["Plan", "Settle the architecture and write the parts list."],
            ["Build", "Write the code and put the pieces together."],
            ["Test", "Put it in front of real users."],
            ["Grow", "Launch it, and tell people about it."]
          ] },
          "Each of these steps needs the context again. You copy the parts list into one tool, paste the plan into another, explain the whole idea once more to a third, and lose something every time. The decisions live in your head and in a dozen old conversations.",
          { quote: "Then what? That question is the reason MiniMe exists." }
        ]
      },
      {
        title: "One workspace, start to finish",
        blocks: [
          "MiniMe keeps one project in one workspace through every stage. The idea you typed on the first day is still there when you test the thing you built from it.",
          { steps: [
            ["Chat", "Describe the idea in plain words."],
            ["Notebooks", "Learn what you need to know, with mind maps and quizzes."],
            ["Research and Plan", "Understand the problem, then design the answer."],
            ["Build, Test and Growth", "Make it, try it and ship it."]
          ] },
          "The workspace has eleven tabs, which between them cover seven stages of a project's life.",
          { table: { head: ["Tab", "What it holds"], rows: [
            ["Chat", "The conversation where a task begins."],
            ["Notebooks", "Mind maps, step-by-step workflows and quizzes."],
            ["Research", "Sources and analysis for a question."],
            ["Plan", "The written plan and its diagrams."],
            ["Build", "Files, a code editor and the chat beside them."],
            ["Test", "Simulations, personas and reports."],
            ["Growth", "Posts, voice and calendar for the launch."],
            ["Role Library", "The roles that specialists are hired from."],
            ["Workflow Templates", "Saved shapes of work."],
            ["Token Usage", "What the work has used."],
            ["Settings", "Your account and its choices."]
          ] } },
          { fig: S + "07-landing.webp", w: 900, h: 486, cap: "The landing page: from a rough idea to a finished build, carried by one AI." },
          "The point of the tabs is not to have many tools side by side. It is that they are views of the same project. A plan can be promoted onwards, the chat stays open beside the work, and what one stage learned is there for the next."
        ]
      },
      {
        title: "Chat",
        blocks: [
          "Everything starts as a sentence. There is no form to fill in and no template to choose first. You say what you want in plain words, and the request is read, sized and handed to whoever should do it.",
          "The screen has three parts. On the left are your chats, gathered by project. In the middle is the conversation. On the right is the working panel, which shows who is on the job: for the drone request, a technical writer, a 3D modeller, a documentation writer, an architecture diagrammer and a schema diagrammer, each with its time, and under them a live graph of how the work was routed.",
          "Every answer says how much effort it was given. A short question about ten lines of code comes back marked **Instant**. The drone project came back marked as the heaviest tier, and you can see why in the panel beside it.",
          { h: "What you can do from here" },
          { ul: [
            "Attach files to a request.",
            "Leave the effort on automatic, or choose it yourself.",
            "Watch the specialists as they work and recheck.",
            "Keep the answer in the workspace and carry it into the next tab."
          ] },
          { film: "mini-me-chat-film" }
        ]
      },
      {
        title: "Notebooks",
        blocks: [
          "A project often stalls on something you do not yet understand. Notebooks is where you stop and learn it, without leaving the project.",
          "A notebook draws a topic as a mind map. In the example below the subject is the alternator: the basics lead to how it is constructed, and from there to the armature windings and the damper windings. The map is not only a picture. Click a node and MiniMe writes a step-by-step workflow for that one topic, so that a large subject turns into a short list of things to learn in order.",
          { fig: S + "02-notebooks.png", w: 1857, h: 971, cap: "A mind map of one subject, and the workflows written for the nodes that were clicked." },
          "Quizzes sit beside the maps. They are the quick way to find out whether the reading has stuck before you make a design decision that depends on it.",
          "The notebooks belong to the project like everything else. When you come to plan, what you studied is part of what the workspace already knows."
        ]
      },
      {
        title: "Research",
        blocks: [
          "Before building, it pays to find out what is already known. The Research tab takes a question, searches for sources and keeps them with the project.",
          "In the screen below the question concerns attention mechanisms in transformer models. The left side lists what was found, each entry with its year. Beside it, the chat has written a survey of the papers: the themes they share, the main contribution of each, and a table that sets them side by side.",
          { fig: S + "03-research.png", w: 1857, h: 971, cap: "Sources found for a research question, with a written survey of them beside the list." },
          "Sources are only the first of the views. The tab also lays research out in these ways:",
          { terms: [
            ["Citation graph", "How the papers point to one another."],
            ["Extraction table", "The same facts pulled from each source, in rows."],
            ["Contradictions and consensus", "Where the sources disagree, and where they agree."],
            ["Dataset analysis", "A look at the data itself."]
          ] },
          "When the question is answered well enough, the work can be promoted to Plan, so that the design starts from what was found and not from memory."
        ]
      },
      {
        title: "Plan",
        blocks: [
          "Planning is where an idea stops being a wish. From one prompt, the Plan tab writes a product requirements document and draws an architecture, and then goes further, down to a rough layout in three dimensions.",
          { h: "The example: a plant that asks for water" },
          "The project is a battery-powered monitor for the moisture of a plant's soil. The requirements document names every part, how many of each, what each is for and where it can be bought: from the microcontroller and the sensors down to the rubber gasket, the screws and the heat-shrink tubing. It closes with a total estimated cost of about 35 to 45 US dollars, not counting the material for the 3D-printed case.",
          { fig: S + "08-prd.webp", w: 849, h: 408, cap: "The end of the generated parts list, with its total estimate." },
          "Beside the words is the diagram. Power runs from a lithium cell to a boost converter, through a low-dropout regulator and into an ESP32 microcontroller. The microcontroller reads moisture from a capacitive soil sensor and temperature and humidity from a second sensor, shows the values on a small display and sounds a buzzer when something needs attention.",
          { fig: S + "04-plan-architecture.png", w: 1857, h: 971, cap: "The architecture diagram, filled in from the chat, with the parts list still open beside it." },
          { h: "Seven views of one plan" },
          { terms: [
            ["PRD", "What is being made, the parts it needs and what they cost."],
            ["Architecture", "The blocks and what passes between them."],
            ["Schema", "The shape of the data the product keeps."],
            ["API Contract", "What the parts of the software promise each other."],
            ["Devil's Advocate", "The case against the plan, argued on purpose."],
            ["Feasibility", "Whether it can be done as written."],
            ["Blueprint", "Parts, wiring and the mechanical layout."]
          ] },
          "The blueprint places the parts inside a box you can turn with the mouse. There are ten of them, coloured by kind: microcontroller, sensors, modules, the buzzer and the power parts. It says plainly what it is: a rough layout with estimated dimensions, not engineering-grade CAD. It is there so that you can see early whether the pieces could fit, before you order them or print a case.",
          { fig: S + "05-plan-blueprint.png", w: 1857, h: 971, cap: "The mechanical view of the blueprint: ten parts laid out in an estimated enclosure." },
          "A plan can be marked complete or partial, and then promoted to the next stage. Nothing has to be typed out again on the way."
        ]
      },
      {
        title: "Build",
        blocks: [
          "Build is a working editor inside the project. There is a tree of files, an editor with syntax colouring, panels for problems, console and history, and the chat beside all of it.",
          "Because the chat can see the file you are in, you can select a few lines and ask about them. In the screen below the question is simply what the code does, and the answer walks through it step by step. The file is a small demonstration, two numbers and their sum, chosen so that the whole exchange fits on one screen.",
          { fig: S + "06-build.png", w: 1487, h: 776, cap: "The code editor, with a question about the selected lines answered in the chat beside it." },
          "Alongside the editor the tab keeps the tasks to be done, the instructions they were given and the wireframes of the screens. The chat can be asked to explain, or asked to edit.",
          "Work that is ready can be promoted onwards, to be tried out or announced, with its plan still attached."
        ]
      },
      {
        title: "Test",
        blocks: [
          "The honest way to test a product is with real people, and nothing replaces that. But real people are slow to gather, and there is much that can be caught before you ask for their time.",
          "The Test tab runs simulations. It hires personas, gives each of them a brief and lets them react to your product as that kind of person would. Three of them are shown here.",
          { terms: [
            ["The enthusiast", "A customer who likes the idea but stays realistic: benefits, drawbacks and what would make them decide."],
            ["The skeptic", "A customer who is hard to convince and looks for weak claims, doubts and missing reasons."],
            ["The critic", "A reviewer who weighs strengths against risks and asks for evidence."]
          ] },
          { fig: S + "09-personas.webp", w: 729, h: 576, cap: "The briefs that simulated customers are hired from." },
          "The briefs come from the same store as the Role Library, and you can read and edit them. Around the personas are the other views of testing: run a simulation, read the friction reports, set a red team on the product, and go back through the history of earlier runs.",
          "A simulated customer is a rehearsal and not a verdict. Its job is to find the obvious holes while they are still cheap to fill."
        ]
      },
      {
        title: "Growth",
        blocks: [
          "Shipping is not the end of a project. Someone has to hear about it. The Growth tab is for that, and it starts from the same project, so it already knows what was made and why.",
          "Content fan-out is the simplest part. You write the core message once and pick where it should go: X, LinkedIn, an Instagram caption, a press release, Facebook, the opening of a blog post, or a platform you name yourself. Each version is written for its place and comes back as a card you can copy.",
          { fig: S + "10-growth.webp", w: 729, h: 573, cap: "One message, adapted for the platforms you choose." },
          { h: "The rest of the tab" },
          { terms: [
            ["Brand voice", "How the product should sound."],
            ["Calendar", "What goes out, and when."],
            ["Content audit", "A check on what you have already written."],
            ["Analytics", "Planned, and marked in the product as coming soon."]
          ] }
        ]
      },
      {
        title: "How it works",
        blocks: [
          "Not every request deserves a team. Asking what a line of code does should be instant and cheap. Designing a piece of hardware should be given time, several specialists and a second look. So MiniMe routes each request by the effort it needs.",
          { table: { head: ["Tier", "Name", "Meant for"], rows: [
            ["0", "Instant", "A quick question with a quick answer."],
            ["1", "Direct", "A task one good pass can do."],
            ["2", "Fixed", "Work with a known shape and known steps."],
            ["3", "Adaptive", "A hard task, where the team is chosen as it goes."]
          ] } },
          "The path of a request has four steps.",
          { steps: [
            ["Ask", "You write what you want."],
            ["Route", "The tier is chosen."],
            ["Work and recheck", "Specialists do the parts and check the results."],
            ["Save", "The result is kept in the workspace."]
          ] },
          { stats: [["59", "specialist agents"], ["46", "roles in the Role Library"]] },
          { fig: S + "11-routing.webp", w: 648, h: 630, cap: "The routing graph of a real task: the request comes in, is classified, and passes through the specialists chosen for it." },
          "The graph is live while the task runs. Each node shows whether it is done, running, waiting for your approval or has failed, so that a long task is something you can watch and not only wait for."
        ]
      },
      {
        title: "Who it is for",
        blocks: [
          "Chat assistants answer well and then forget. App builders aim at a whole project but keep little of how you got there. Note and research tools remember, but stop at understanding. MiniMe aims at the corner that is left: the whole project, remembered.",
          { quote: "Not another chat box: a workspace that carries the project." },
          "Three things together make that work: memory of the project, routing that gives each task the right effort, and a workspace that covers the whole life of the work. Language models keep improving, and MiniMe routes to them. The workspace is the product.",
          { h: "The first people we have in mind" },
          "Students and independent builders: people with a real idea, little time and less money, who pay in taka. We start close to home, then reach wider across South Asia, and then anywhere. Models have become cheap enough that a free way to start is possible, which matters a great deal for this group."
        ]
      },
      {
        title: "Where it stands",
        blocks: [
          "MiniMe is in development and has not launched. The workspace, its tabs and the routing shown in this book are built. The work now is to get it ready for other people.",
          { h: "What we are looking for" },
          { ul: [
            "Mentors, especially on product and pricing.",
            "Pilot users with a real project they want to finish.",
            "Honest feedback on what it should cost."
          ] },
          "Our goal is to have 1,200 people building with it within six months. That is a target we have set for ourselves, not a result.",
          { h: "Who is building it" },
          { people: [
            ["assets/img/team/shuaib-islam.webp", "S. M. Shuaib Islam Sayad", "Co-founder and CEO", "https://www.linkedin.com/in/unavailable4u"],
            ["assets/img/team/shaikh-muhammad.webp", "Shaikh Md Abu Ahad", "Co-founder and CTO", "https://www.linkedin.com/in/shaikh-md-abu-ahad-a79101442"]
          ] },
          "If you have an idea that has been waiting for months, that is exactly the kind of idea we would like to hear about. You will find us at wearenext.tech."
        ]
      }
    ]
  };
})();

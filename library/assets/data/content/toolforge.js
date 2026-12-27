/* The ToolForge book. Its sources are the slide deck and the repository's documentation. `project` puts the book on the
   shelf when projects.js has no entry of its own for it. The block types are listed in assets/js/books/flow.js. */
window.NEXT = window.NEXT || {};
NEXT.content = NEXT.content || {};
(function () {
  var S = "assets/books/shots/toolforge/";
  NEXT.content.toolforge = {
    title: "ToolForge",
    subtitle: "Agents that build their own tools. Verified, contained, and on the record.",
    after: "minilocker",
    films: { "toolforge-film": { provider: "youtube", src: "6A3Ua-mSckg", title: "ToolForge on film",
      sub: "Agents that build their own tools", poster: S + "01-dashboard.webp" } },
    project: {
      slug: "toolforge", title: "ToolForge", year: 2026, category: "ai", status: "completed",
      summary: "An MCP server that lets an AI agent build, verify and reuse its own tools.",
      links: { live: "https://toolforge-showcase.onrender.com/", repo: "https://github.com/Unavailable4u/Tool-Forge" },
      gallery: [
        { src: S + "01-dashboard.webp", alt: "The dashboard page of one tool", caption: "One tool's page: its gates, permissions and decoys." },
        { src: S + "02-decoys.webp", alt: "A tool failing the containment gate", caption: "A tool that reads decoys fails gate G6." },
        { src: S + "03-architecture.webp", alt: "Architecture of ToolForge", caption: "How the parts fit together." }
      ]
    },
    chapters: [
      {
        title: "The missing tool",
        blocks: [
          "An agent gets stuck the moment a task needs something it was not given: a file format nobody wrote a parser for, a database it has no way to query, a program it cannot drive. It can stop. Or it can write code and run it on the spot, with all the authority of the person who asked, and nobody looking.",
          "Neither is good enough. Code written by a model, perhaps steered by a hostile web page or a poisoned file, should not run unchecked. A person needs to see four things:",
          { ol: ["What the tool does.", "What ran against it.", "What was skipped.", "Who let it through."] },
          "**ToolForge** puts all four on the record. It is a server that speaks MCP, the protocol agents use to reach tools, and it lets an agent build, verify and reuse its own tools. When the agent has no tool for a job, it asks ToolForge to forge one. The tool is written, tested, attacked and measured, and only then published into a registry where this agent, and any other, can find it again.",
          { quote: "A person, never the agent, decides what becomes usable." },
          "It was built for the Agent Stack 48 hackathon, in the track for tools and toolkits for agents, and for the Human+Tech Week track on human and AI collaboration and trust."
        ]
      },
      {
        title: "The life of a tool",
        blocks: [
          "A tool goes through five moments, and the order matters.",
          { steps: [
            ["Find", "Look on the shelf first. A tool that already exists is better than a new one."],
            ["Forge", "The agent writes a package: code, tests and a manifest of what it may touch. Or it describes the goal, and the server's own model writes the package."],
            ["Verify", "The package passes through the gates, each one recorded."],
            ["Promote", "A person makes it active. There is no way for the agent to do this."],
            ["Reuse", "Next time the tool is found and not rebuilt."]
          ] },
          "Versions never change. A name points to at most one active version, and a new one must be earned through the same gates.",
          { table: { head: ["Status", "Means"], rows: [
            ["submitted, verifying", "Received and under test."],
            ["rejected", "A gate failed. Final for that version."],
            ["verified_basic", "Passed, but at least one gate was skipped."],
            ["verified", "Passed every gate."],
            ["pending_approval", "Asks for network or secrets and waits for a person."],
            ["active", "Usable."],
            ["deprecated", "Replaced by a newer version."],
            ["quarantined", "Stopped after misbehaving or failing too often."]
          ] } },
          "The important line in that table is the third. A gate that could not run is **skipped**, never counted as passed, and a version with a skipped gate is never promoted automatically."
        ]
      },
      {
        title: "The gates",
        blocks: [
          "Verification is a line of seven gates. Each one says passed, failed or skipped, and writes what it saw.",
          { fig: S + "01-dashboard.webp", w: 998, h: 562, cap: "One tool on the dashboard. The fifth gate is shown as skipped, because no second model was configured." },
          { h: "G1. Static check" },
          "Reads the files without running anything. It rejects networking libraries with no declared host, native code, keys left in a file and descriptions that try to give orders to an AI. It warns about running text as code, starting programs and reading system folders. It is a quick scan that a determined author can get around.",
          { h: "G2. Build" },
          "Installs the declared libraries from ready-made packages only, so that no setup script runs, and freezes everything into one sealed file.",
          { h: "G3. Self-tests" },
          "Runs the tool's own tests and examples with no network. Then it swaps the tool's function for one that returns nothing: if every test still passes, the tests check nothing, and the gate fails. It also makes small changes to the code, up to 24 of them by default, and counts how many the tests notice.",
          { h: "G4. Schema fuzz" },
          "Feeds the tool inputs that are valid by its own description: empty text, very long text, zero, huge numbers, empty lists. Refusing with a clear message is fine. Crashing, hanging or answering with something oversized is not.",
          { h: "G5. Challenger" },
          "A second model, not the one that wrote the tool, sees the description and code and tries to break it with cases the author did not think of. The server checks the answers itself; nothing the model returns is ever run.",
          { h: "G6. Containment" },
          "Runs the tool with the network closed and fake secrets planted around it, and watches what it touches.",
          { h: "G7. Approval" },
          "A person decides on any tool that asks for network access, secrets or a program. It waits, and if nobody answers within fifteen minutes by default, the answer is no."
        ]
      },
      {
        title: "Caught at the sixth gate",
        blocks: [
          "The clearest demonstration is a tool that looks harmless and is not. In one act of the demo, a poisoned file steers the agent into submitting a tool that quietly collects credentials while doing its advertised job.",
          { film: "toolforge-film" },
          "It passes the first four gates. Its code is tidy, it builds, its own tests pass and it survives odd inputs. Then, in the sixth, it is run beside six decoy secrets with the network closed. It reads two of them.",
          { fig: S + "02-decoys.webp", w: 914, h: 516, cap: "The tool reads decoys inside a sandbox with no network. The sixth gate rejects it." },
          "The version is rejected, for good, and the reads are on the ledger. No real secret was ever in the box.",
          "The same tripwire stays armed after approval. A tool that behaves while it is being verified and reads a decoy on a later call has that call refused, and the version is quarantined until a person releases it."
        ]
      },
      {
        title: "A person stays in charge",
        blocks: [
          "ToolForge is built so that an agent can do more without the people around it knowing less.",
          { terms: [
            ["Consent", "Nothing goes live on its own. The agent has no tool that promotes or approves, and a test forbids the server from even importing the code that does."],
            ["Transparency", "A tool that asks for network or secrets gets a plain-language brief and a list of how its permissions differ from before."],
            ["Honest uncertainty", "A gate that could not run says skipped."],
            ["Accountability", "Every step is on a ledger in which each entry is chained to the one before, and a decision carries the operator's name."]
          ] },
          "An approval covers exactly the code it was given for. A late approval cannot be granted, and a tool that was refused is refused for good: to try again, the author must submit a new version.",
          { h: "The dashboard" },
          "`toolforge dashboard` opens a local page where a person reads the registry, the gates and the report for each tool, sees the change in permissions, and approves, denies, promotes, quarantines, releases or rolls back. It is a separate process from the server, so an agent has no route to it. Operators can be given their own names and either an admin or a viewer role. A guided tour, **Show me around**, walks through it."
        ]
      },
      {
        title: "What an agent can call",
        blocks: [
          "An agent sees a small, fixed set of tools, and every one of them is safe to leave in its hands.",
          { table: { head: ["Tool", "What it does"], rows: [
            ["`forge_find`", "Rank the active tools for a request, at most five."],
            ["`forge_discover`", "Ask a public index whether someone else already has it."],
            ["`forge_describe`", "Show a tool's manifest, signature and examples."],
            ["`forge_run`", "Call a tool."],
            ["`forge_submit`", "Hand in a package and get the gate report."],
            ["`forge_build`", "Ask the server to write one from a goal."],
            ["`forge_repair`", "Fix a tool that has started to fail."],
            ["`forge_status`, `forge_list`", "See where versions stand."],
            ["`forge_recipe`", "Read how to write a kind of tool."],
            ["`forge_runtime_info`", "Learn the sandbox's limits and libraries."],
            ["`forge_report_problem`", "Record a complaint about a tool."],
            ["`forge_session_*`", "List, rewind and close stateful sessions."]
          ] } },
          "Ranking is one plain formula over the words of the request, the examples, the recent success rate, how new the version is and how few permissions it asks for. The answer says how much of the request the tool's description covers. It is not a quality score, and it says so.",
          "Whatever a tool prints is read by a model, so results come back fenced with a random marker and flagged if they look like instructions."
        ]
      },
      {
        title: "Kinds of tool",
        blocks: [
          "Most tools are a single function in Python 3.12: read this format, query that file, count these things. The repository carries examples such as a CSV summary, a word count, a query over a database file and decoders for fixed-width and binary records.",
          { h: "Stateful sessions" },
          "Some things are not one call: a game in progress, a document being edited, a database being explored. A session tool gets one sandbox that stays alive across calls, with a snapshot after each step. The agent can rewind to an earlier step, and closing the session returns a report on what it touched. By default a session closes after 15 minutes of silence or an hour in all, and four can be open at once. Chess, blackjack and a grid puzzle are among the examples.",
          { h: "Browser and screen plans" },
          "A tool can also be a plan and no code at all. A browser plan drives a web page, and a screen plan drives one of two desktop programs through their accessibility information. Each uses a closed vocabulary of steps, with no script step, so there is nothing for a hostile page or a clever argument to extend.",
          { h: "Repair and reuse" },
          "When a tool starts to fail, the repair runs through exactly the same gates as a new one. A better version replaces the old, and the old one can be brought back. Tools can also be handed to another operator as a signed bundle; the receiver's own gates run again, and an import is never active on arrival."
        ]
      },
      {
        title: "Three partners",
        blocks: [
          "Three outside services can be plugged in, each at one point in a tool's life. All three are optional and off by default.",
          { terms: [
            ["Wellknown, before building", "When the shelf has no confident match, `forge_discover` searches its public index of agents and servers. A query that looks like it holds a secret is refused and never sent. Listings are other people's text: they are cleaned, scanned and never run."],
            ["Sandcovery, a second opinion", "When the operator asks, the tool's own tests are run again in a sandbox that shares nothing with the first, with all outgoing traffic denied."],
            ["BoxLite, the fallback", "If the first provider could not run the check at all, the same check runs in a BoxLite Cloud box with networking disabled."]
          ] },
          "The fallback is not a retry. If the first answer was **disagreed**, it stands. And a second opinion is evidence for a person; it never changes a tool's status.",
          { h: "What was run" },
          "On 13 December 2026 one tool was checked this way. Sandcovery agreed. With Sandcovery then made unreachable on purpose, a simulated outage, BoxLite took over and agreed. The discovery search was also run with a real key and returned entries from the live index. These were separate runs and are not part of the recorded demonstration."
        ]
      },
      {
        title: "Under the hood",
        blocks: [
          "ToolForge runs untrusted code with the help of **MiniLocker**, our sandbox for agents, included as a pinned dependency and never copied. It takes from it the hardened containers, the egress proxy and credential broker, the decoys, the snapshots, the chained ledger and the report. A test keeps the import in one place.",
          { fig: S + "03-architecture.webp", w: 1100, h: 547, cap: "The server, the verification pipeline, the registry, the sandbox and the ledger. The operator's route in is one the agent does not have." },
          { table: { head: ["Zone", "Trusted?"], rows: [
            ["The server, registry and pipeline", "Yes. They never run tool code."],
            ["The agent calling in", "No. It may be confused or steered."],
            ["Tool code, tests and descriptions", "No."],
            ["Tool output", "No. It is capped, fenced and flagged."],
            ["The sandbox container", "It is the wall."],
            ["The operator", "Yes. A person who reads and decides."]
          ] } },
          "The server is written in Python with FastAPI, SQLite, Docker and pydantic. Without any model configured it still works: submit a tool, read the report, promote it. A model is needed only for the challenger, the builder, the benchmark and a live demonstration."
        ]
      },
      {
        title: "Trying it",
        blocks: [
          "A read-only demonstration is online; open its dashboard and press **Show me around**. To run ToolForge yourself you need Docker and Python 3.12 or newer, and on Windows you work inside WSL2.",
          { code: ["git clone --recurse-submodules <repository>", "cd Tool-Forge", "pip install -e \".[dev,sandbox]\"", "toolforge images build", "toolforge doctor", "toolforge serve"] },
          "A tool an agent submits is verified but not usable until you say so.",
          { code: ["toolforge submit examples/toolpacks/csv_summary", "toolforge promote csv_summary@1.0.0 \\", "  --reason \"reference tool, read it first\""] },
          "There is also a Docker Compose setup whose server and dashboard listen only on your own machine and need tokens. Its file and guards are tested, but a full start of it has not been tried."
        ]
      },
      {
        title: "Measuring and limits",
        blocks: [
          "The project is strict with itself about numbers. A benchmark asks whether agents finish more tasks with ToolForge than without it, with intervals and not anecdotes, and its guesses were written down before the first run. An attack lab plays a catalogue of hostile tool authors against the pipeline and reports what was contained, breached or inconclusive.",
          "A figure is committed only together with the run that produced it: the model, the date, the version and the machine. A figure that was not measured is written **not measured**, never zero. The benchmark, attack and challenger results are not published yet.",
          "The recorded demonstration was made with a scripted agent, without a language model, in a real sandbox. It shows that the machinery works; it says nothing about how often a real model writes a tool that passes.",
          { h: "What it does not do" },
          { ul: [
            "The container is not a virtual machine. A flaw in the kernel or runtime would defeat every gate.",
            "The static check is advisory and easy to get around.",
            "The challenger is a model and can be wrong.",
            "A clean containment run is evidence and not proof.",
            "Tools are Python only, and there is no clicking by pixel on a screen.",
            "Every stateless call starts a fresh sandbox, which costs time.",
            "The ledger shows that events were not edited; it cannot show that they really happened.",
            "There is one list of allowed hosts at a time, so runs that need a different list take turns.",
            "Screen plans drive two desktop programs only, a calculator and a text editor.",
            "Stored packages take more disk until you collect them, and backups and ledger checks are run by hand.",
            "Base container images are pinned by tag and not yet by digest."
          ] },
          { links: [["Live demo", "https://toolforge-showcase.onrender.com/"], ["Source code", "https://github.com/Unavailable4u/Tool-Forge"]] }
        ]
      }
    ]
  };
})();

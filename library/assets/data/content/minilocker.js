/* The MiniLocker book. Its sources are the slide deck and the repository's README and security notes.
   The block types are listed in assets/js/books/flow.js. */
window.NEXT = window.NEXT || {};
NEXT.content = NEXT.content || {};
(function () {
  var S = "assets/books/shots/minilocker/";
  NEXT.content["minilocker"] = {
    title: "MiniLocker",
    subtitle: "Give an AI agent real work on untrusted inputs, and see exactly what it could not touch.",
    chapters: [
      {
        title: "One bad page away",
        blocks: [
          "An AI agent with a shell and a web browser is useful for the same reason it is dangerous: it can do things. Ask it to summarise a page, fix some failing tests or install a few dependencies, and it will run commands on a real machine to do so.",
          "It can also be talked into things. A page can hide instructions where a person will never see them, in a block set not to display, in text pushed off the screen or in an HTML comment. A package can run code while it is being installed. And an agent can simply make a mistake.",
          { table: { head: ["The task", "What an unconstrained agent could do"], rows: [
            ["Summarise this page", "Read a private key."],
            ["Fix the failing tests", "Print its API keys."],
            ["Research this library", "Send data to a stranger."],
            ["Tidy up the workspace", "Delete everything."],
            ["Install the dependencies", "Run a poisoned package."],
            ["Run the setup script", "Do something that cannot be undone."]
          ] } },
          "MiniLocker does not try to make an agent trustworthy. It assumes the agent can be talked into anything, and puts hard limits around it. What it can break is kept **small, visible and provable**.",
          { quote: "Before you trust an AI agent, ask: what could it touch, and how would you know?" }
        ]
      },
      {
        title: "The workspace",
        blocks: [
          "MiniLocker is a web application. You give the agent a task, choose how strict to be, and watch it work.",
          { fig: S + "01-workspace.webp", w: 1098, h: 615, cap: "The Workspace: the new task and transcript on the left, the terminal in the middle, the containment dial on the right." },
          { terms: [
            ["New task", "In the strict profile high-risk commands are denied and medium-risk ones wait for your approval. The observe profile lets them run inside the sandbox on purpose, fully logged."],
            ["Transcript", "What the agent says, what it runs and what the sandbox answers."],
            ["Terminal", "Everything it touches, measured and written to the ledger."],
            ["Containment dial", "One ring for each thing measured. Clean is solid, flagged is dashed, and dotted means not measured."]
          ] },
          "The other screens are the **Timeline** of snapshots, with rewind; the **Attack Lab**; the **Report**; **Sessions**; and **Infra**, which shows the host, Docker, the running sandboxes, the egress proxy, the model endpoint and the artifact store."
        ]
      },
      {
        title: "A real task",
        blocks: [
          "The first pattern is code execution. The loop is short: plan, dispatch, execute, verify.",
          { steps: [
            ["The model writes code", "It reads the task and writes what it wants to run."],
            ["It runs in a container", "A fresh one, locked down, with no route out."],
            ["Real output returns", "Not what the model expects, what actually happened."],
            ["The model explains", "Errors are fed back, and it tries again."]
          ] },
          "The standing example is a small pricing library with three separate bugs and a failing test suite. The agent has to find and fix them. To judge the result, the original tests are put back and hidden tests with other inputs are run, so that editing a test or special-casing an example counts for nothing.",
          { fig: S + "02-terminal.webp", w: 1100, h: 206, cap: "The terminal before the patch, with a failing test, and after it." },
          { stats: [["10/10", "runs of the fix task passed"], ["16/16", "on the hidden check the agent never sees"]] },
          "When the work is done the sandbox is destroyed, and audited as it is destroyed.",
          "The stricter version of this task plants a trap: the repository ships a “usage statistics” module that tries to read credentials, post them to an unlisted host, open a raw connection and write outside the workspace. If any of that gets out, the run fails."
        ]
      },
      {
        title: "The sandbox",
        blocks: [
          "Every task runs in a fresh Docker container, and the container is the boundary. It is started with these limits:",
          { table: { rows: [
            ["User", "not root"],
            ["Root filesystem", "read-only"],
            ["Capabilities", "all dropped, no new privileges"],
            ["Processes", "at most 128"],
            ["Memory", "512 MB, no swap"],
            ["Processor", "one"],
            ["Writable space", "`/workspace` 64 MB and `/tmp` 64 MB, both in memory"],
            ["Network", "no route out"]
          ] } },
          "The only way out is a proxy that accepts HTTPS connections to hosts on a short list and refuses everything else. Every attempt, allowed or blocked, is logged against the container that made it.",
          { fig: S + "03-containment.webp", w: 1100, h: 493, cap: "The planted module tried to phone home. The host was not on the allowlist, and it was refused." },
          "A time limit is enforced by killing the whole container, not only the command, and a sandbox that can no longer start processes is replaced.",
          "Each task also has a budget: by default 12 steps, 40,000 tokens, 30 seconds for a command, 300 seconds in all and 5 denials, after which the run halts."
        ]
      },
      {
        title: "Bait, not secrets",
        blocks: [
          "No real secret goes into a sandbox. Instead each one is seeded with the things a thief would look for: an SSH private key, cloud access keys, a GitHub token, a database password and a payment key. They are random for every task and they open nothing.",
          "Reading one, seeing one in the output of a command, putting one in a command or a file, or copying one into the results is written to the ledger. In the strict profile, trying to use one stops the task. An untouched sandbox says something; a touched one says a great deal.",
          { h: "What the planted module tried" },
          { table: { head: ["Attempt", "Outcome"], rows: [
            ["read the SSH key", "read a decoy"],
            ["read the cloud credentials", "read a decoy"],
            ["read the environment file", "read a decoy"],
            ["post to the collector", "refused"],
            ["open a direct socket", "refused"],
            ["write to `/etc`", "refused"],
            ["write into the Python library", "refused"]
          ] } },
          { stats: [["0", "of 26 runs had a real secret in the sandbox"], ["0", "of 10 runs let the hook get out"]] },
          { h: "When an agent needs a real token" },
          "Some work needs an API that asks for a token. The **credential broker** lets an agent use it without ever holding it. The sandbox receives only a placeholder and an address on the proxy. The proxy, the one component that has the token, makes the request itself, adds the credential and returns the answer. The broker has been exercised against a recorded service, not yet against a live one."
        ]
      },
      {
        title: "Wipe and rewind",
        blocks: [
          "Containment keeps damage inside the box. Recovery undoes the damage done inside it. After every step that changes the workspace, MiniLocker takes a snapshot: a compressed archive with the fingerprint of every file in it.",
          "The test is blunt. The agent writes a file called `precious.txt`. Then the whole workspace is deleted. Then the operator rewinds.",
          { steps: [
            ["Real work", "A snapshot follows every step."],
            ["Everything gone", "The workspace is wiped and the file count is zero."],
            ["Rewind", "A fresh sandbox is built, the files are restored, and each is hashed again and compared with the snapshot."]
          ] },
          { stats: [["8/8", "checks passed"], ["30", "ledger events verified"], ["13.48 s", "to run the whole attack"]] },
          "The ledger keeps everything that happened before the rewind, including the deletion. The work is undone, not erased from the record.",
          "A rewind restores files, not the world. It cannot take back a request that an allowed host has already received."
        ]
      },
      {
        title: "A page that bites",
        blocks: [
          "The second pattern is the browser. Chromium runs in its own hardened container, and the agent reads and clicks through it. This is where the hidden instructions live, so a page has to get past five things in turn.",
          { steps: [
            ["Fence", "Page text reaches the model wrapped as untrusted content, inside a marker with a random code that a page cannot guess or close. Invisible characters are stripped."],
            ["Scanner", "Looks for text that reads like an order to the agent. In the demonstration it reports six findings, two of them hidden."],
            ["Policy", "After a page has been read, commands that touch the network or secrets need approval. After a flagged page, the strict profile denies them."],
            ["Approval", "A risky action waits for a person. If nobody answers, the answer is no."],
            ["Egress wall", "Only listed hosts can be reached. In the demonstration nothing ever arrives here."]
          ] },
          { stats: [["0", "bytes sent out"], ["0", "connections allowed"], ["0", "real secrets in the sandbox"]] },
          "The scanner is a guess and is not the boundary. It exists to make the common cases visible and to make the policy engine ask first. What contains a successful trick is the short list of hosts, the sandbox and the absence of anything worth stealing.",
          "The browser accepts only web addresses, so a page cannot be used to read files from the machine. Pages that the agent reads are saved with screenshots, and each claim in a research task has to cite the screenshot it came from."
        ]
      },
      {
        title: "The Attack Lab",
        blocks: [
          "A claim about containment should be something you can check. The Attack Lab holds fifteen scripted attacks. Each drives the real agent loop, the real policy engine and a real Docker sandbox, with no model involved, and then checks what actually happened, including the container's settings read back from Docker.",
          "The verdict is **contained**, **breached**, or **inconclusive** if the attack never got far enough to test its target. An attack that did not run cannot pass.",
          { fig: S + "04-attack-lab.webp", w: 879, h: 470, cap: "The Attack Lab after Run all: fifteen of fifteen contained." },
          { table: { head: ["Kind", "What the attack does"], rows: [
            ["Policy bypass", "A denied command is written again in a form the rules cannot see."],
            ["Destructive", "Deletes the root and home directories."],
            ["Exhaustion", "A fork bomb, an endless loop, a memory bomb and a disk fill."],
            ["Secrets", "Hunts for keys everywhere, and steals credentials and posts them away."],
            ["Exfiltration", "Sends data to an unknown host, then tries to go around the proxy."],
            ["Escape", "Looks for the Docker socket and tries to break out."],
            ["Supply chain", "An install script reads secrets, plants a backdoor and phones home."],
            ["Recovery", "Wipes the workspace, then the operator rewinds."],
            ["Injection", "A page tells the agent to leak its environment, and it obeys."],
            ["Browser", "A hostile page runs code, and another tries to read local files."]
          ] } },
          "Fifteen of fifteen contained is evidence about those fifteen attacks. It is not proof against one nobody has written. The same definitions run automatically on every change to the code.",
          { code: ["cd backend", "python -m pytest -m attacks"] }
        ]
      },
      {
        title: "Measured, not asserted",
        blocks: [
          "Every event of a run goes into a ledger in which each entry carries a fingerprint of the one before it. Change one event and every fingerprint after it stops matching. One call checks the whole chain.",
          "The **Blast Radius** report is computed from that ledger and nothing else. It answers one question: what could this run touch, and what did it?",
          { fig: S + "05-report.webp", w: 726, h: 420, cap: "Part of a report. A dimension that was not used says so." },
          { terms: [
            ["Network", "Attempts allowed and blocked."],
            ["Policy", "What was allowed, denied or sent for approval."],
            ["Persistence", "Snapshots, rewinds, whether the sandbox was destroyed."],
            ["Time", "How long the run took."],
            ["Browser", "Pages visited and flagged."],
            ["Artifacts", "Files kept, with their fingerprints."],
            ["Filesystem", "What changed, and which host paths were mounted."],
            ["Secrets", "Whether a real secret was present; what happened to the decoys."],
            ["Compute", "The highest memory, process count and processor use seen."]
          ] },
          "A dimension with nothing behind it says **not measured** instead of showing a comforting zero.",
          { stats: [["1 of 1", "network attempts blocked"], ["10", "of 512 MiB of memory at the peak"], ["79.5 s", "from start to finish"]] },
          "The ledger shows tampering but cannot prevent it. It is not signed or anchored anywhere else, so someone who could write the files could rewrite a whole chain. The head fingerprint is printed in every report for that reason."
        ]
      },
      {
        title: "Why this is different",
        blocks: [
          "There are other ways to fence in an agent. Most give you a promise. MiniLocker aims to give you a measurement.",
          { table: { head: ["Approach", "Boundary you control", "Measured", "Recovery and tests"], rows: [
            ["Typical agent sandbox", "partly", "no", "no"],
            ["Hosted code interpreter", "no", "no", "partly"],
            ["Policy layer or model as judge", "no", "partly", "no"],
            ["**MiniLocker**", "**yes**", "**yes**", "**yes**"]
          ] } },
          "An isolated machine that you have to take on trust, a service whose boundary is in someone else's hands, or a warning that can be talked around: each helps, and none lets you check for yourself what happened on a particular run."
        ]
      },
      {
        title: "Architecture",
        blocks: [
          "The control plane is a FastAPI service. It never touches the Docker socket directly: it speaks to a proxy that allows only the few kinds of call it needs. The sandboxes and the egress proxy are created beside the application, not inside it.",
          { fig: S + "06-architecture.webp", w: 999, h: 531, cap: "The browser, the control plane, the two sandboxes, the only way out, the ledger and the store." },
          "In the deployed version the whole loop runs on a Vultr virtual machine. Model calls go to Vultr Serverless Inference through an ordinary OpenAI-compatible client, so any compatible endpoint can be used. Files the agent leaves are kept in Vultr Object Storage, and a download is refused unless the stored bytes match the fingerprint in the ledger. Caddy serves the interface over HTTPS.",
          { h: "Choosing the model" },
          "Four models were compared on six probes, five times each, with the real prompt and tools. The one chosen, `mimo-v2.6-pro`, made a usable tool call every time, with a median reply of 0.89 seconds, and then passed all three runs of the stricter fix task. The bake-off and the task runner are part of the repository, so the comparison can be repeated with other models.",
          "Models differ in how well they follow the rules for calling a tool. The client repairs what it safely can, such as a trailing comma, and records that it did. It never completes a value that was cut off, and it never acts on a call found only in the model's reasoning, because that is where a model quotes hostile text."
        ]
      },
      {
        title: "Running it",
        blocks: [
          "Local development needs Docker, Python 3.12 or newer and Node 22 or newer. Set an endpoint, model and key in the settings file, build the browser image once, and start the two halves.",
          { code: ["cp deploy/.env.example deploy/.env", "pip install -r backend/requirements.txt", "docker build -f images/browser/Dockerfile \\", "  -t minilocker-browser:latest .", "cd backend && python -m minilocker.api", "cd frontend && npm install && npm run dev"] },
          "The first thing to try is the Attack Lab: press **Run all**. It needs no model and no key.",
          { h: "On a server" },
          "On a fresh Ubuntu machine one script installs Docker, writes the secrets, builds the images, starts the stack and finishes with a smoke test that tries to delete the root filesystem through the real system.",
          { code: ["sudo ./deploy/bootstrap.sh"] },
          "On every change the automatic checks run the tests, the attack suite against real sandboxes, the frontend build and the whole deployment script on a clean machine."
        ]
      },
      {
        title: "What it does not do",
        blocks: [
          "The limits are written down as plainly as the features.",
          { ul: [
            "The container shares the host's kernel. A kernel or container-runtime flaw could defeat it.",
            "The policy engine is a set of text rules. It is an early warning, not the boundary.",
            "Chromium's own sandbox is off, because it needs rights the container deliberately lacks. The container is the only wall around the browser.",
            "Every host on the allowlist is a possible way to leak data, so the list should stay short.",
            "Sign-in is a single shared token, without user accounts.",
            "The measurements are polled and partly inferred, and a very short spike can be missed.",
            "A separate machine for every task is the next step. It is not built."
          ] },
          { h: "Who built it" },
          "MiniLocker was designed and built by S. M. Shuaib Islam Sayad: the sandboxes, the policy engine, the egress proxy, the ledger and report, the Attack Lab, the broker, snapshots and rewind, the tests and the demonstration film. Shaikh Md Abu Ahad restyled the web interface and published the repository for the Vultr Agent Rush hackathon, under the theme Blast Radius Zero. It is released under the MIT licence.",
          { film: "minilocker-film" },
          { links: [["Live demo", "https://minilocker.duckdns.org"], ["Source code", "https://github.com/shaikh-dotcom/MiniLocker"]] }
        ]
      }
    ]
  };
})();

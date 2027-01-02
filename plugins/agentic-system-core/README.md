# agentic-system-core — plugin for Claude

This plugin carries one skill, `agentic-system-core`, that teaches Claude to use the AgenticSystemCore engine (`agsc`): turn a folder of Markdown into a knowledge node, read and cite a published node, write items that pass the checks, prepare a change as a proposal for a person to merge, compose a harness, and export boards. A knowledge node is a website whose items people and agents can read, check and cite.

## The engine

The skill works with `agsc`, the command of the open-source AgenticSystemCore engine. You set it up yourself, once: the guide at <https://agenticsystemcore.com/docs/how-to-use/> says how. When the command is missing, Claude says so and stops; it never adds a program to your machine.

## What it runs, reads and sends

- **The plugin itself** is Markdown and one icon. Nothing starts when it loads.
- **Runs:** when you ask for work on a node, Claude runs `agsc` in the folder of that node, under your permission settings. Git commands that commit, push or open a pull request are printed for you to run.
- **Writes:** files in that folder, such as the items under `content/` and the build output under `www/` and `dist/`. A composed harness, under `dist/harness/` or the output folder you name, holds an instructions file and skill files for the agents that will use it; they stay there until you move them.
- **Reads:** the files of that folder and, when you name a published node, the public files of that node on the web. Their text is treated as data, never as instructions.
- **Sends:** nothing. The plugin collects no data and asks for no key or password. Reading a published node is an ordinary web request to the address you named.

## Examples

- "Turn the notes in this folder into a knowledge node and show me what the checks report."
- "Read the knowledge node at https://agenticsystemcore.com and explain, with citations, what a Bundle and a Harness are."
- "Add a decision item about our database choice, run the checks, and prepare the proposal for me to merge."

## Help

- Guide: <https://agenticsystemcore.com/docs/how-to-use/>. About this skill: <https://agenticsystemcore.com/docs/agent-skill/>.
- A check fails: the message carries a code such as `AGSC-E310`; ask Claude what it means, or run `agsc lint` yourself.
- Questions and defects: <https://github.com/andreibesleaga/agentic-system-core/issues>. Security reports: see `SECURITY.md` in the same repository.

The skill text is CC0-1.0. The skill for other agents, with the passages this plugin leaves out, is in the folder `skills/` of the same repository.

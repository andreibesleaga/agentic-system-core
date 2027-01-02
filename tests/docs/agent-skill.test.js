'use strict';
// tests/docs/agent-skill.test.js — the agent skill in skills/agentic-system-core/ stays
// well-formed and names only real verbs; the copy the Claude Code plugin in
// plugins/agentic-system-core/ carries is the same bytes apart from the passages of LEFT_OUT,
// because the plugin directory refuses a plugin whose text adds a tool server it does not
// declare, or downloads code or instructions from outside it; the marketplace file points at
// that plugin.
//
// Deterministic: reads files only; no process, no clock, no network.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const SKILL = path.join(ROOT, 'skills', 'agentic-system-core');
const PLUGIN = path.join(ROOT, 'plugins', 'agentic-system-core');

/** Every file under `dir`, as sorted paths relative to it. */
function files(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(path.relative(dir, p).split(path.sep).join('/'));
    }
  })(dir);
  return out.sort();
}

/** The verb list the command line declares (src/application/cli/main.js). */
function verbs() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'application', 'cli', 'main.js'), 'utf8');
  const m = /const VERBS = \[([^\]]*)\]/u.exec(src);
  return new Set([...m[1].matchAll(/'([a-z-]+)'/gu)].map((x) => x[1]));
}

test('the skill folder holds SKILL.md and its two reference files, Markdown only', () => {
  assert.deepEqual(files(SKILL), ['SKILL.md', 'references/configuration.md', 'references/connectors.md']);
});

test('SKILL.md frontmatter meets the Agent Skills format', () => {
  const text = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  const fm = /^---\n([\s\S]*?)\n---\n/u.exec(text);
  assert.ok(fm, 'frontmatter block');
  const name = /^name: (.+)$/mu.exec(fm[1])[1];
  const description = /^description: (.+)$/mu.exec(fm[1])[1];
  assert.equal(name, path.basename(SKILL), 'name equals the folder name');
  assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
  assert.ok(name.length <= 64);
  assert.ok(description.length > 0 && description.length <= 1024, `description is ${description.length} characters`);
  assert.match(fm[1], /^license: CC0-1\.0$/mu);
  assert.ok(text.split('\n').length <= 500, 'SKILL.md stays under 500 lines');
});

test('every `agsc <verb>` the skill names is a verb of the engine (AGSC-09-07)', () => {
  const known = verbs();
  for (const f of files(SKILL)) {
    const text = fs.readFileSync(path.join(SKILL, f), 'utf8');
    for (const m of text.matchAll(/`agsc ([a-z][a-z-]*)/gu)) assert.ok(known.has(m[1]), `${f}: "agsc ${m[1]}" is not a verb`);
  }
});

test('the security contact the skill teaches carries no date that expires (AGSC-06-36 derives Expires at build)', () => {
  // A fixed `Expires:` in a first-run example makes `ci` fail from that date on; with
  // the `Contact:` line alone the writer derives `Expires` from the build instant.
  for (const f of files(SKILL)) {
    const text = fs.readFileSync(path.join(SKILL, f), 'utf8');
    assert.doesNotMatch(text, /^\s*Expires:/mu, `${f} shows a dated Expires line`);
  }
  const skill = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  assert.match(skill, /^\s*Contact: \S+$/mu, 'the skill shows the Contact line');
});

/**
 * What the plugin's copy of the skill leaves out or says another way: [file, the text of
 * skills/agentic-system-core/, the text of the plugin's copy]. Four groups: the engine's
 * tool server, which the plugin does not declare; commands that download or install a
 * program, and text that takes its instructions from a web address or a cloned repository;
 * passages about settings or memory files on the person's machine; and work that changes
 * another assistant or starts a program (steering files, installed skills, agent lanes,
 * `agsc run`), which the directory holds to need a person's approval. To update the copy
 * after a change to the skill: copy the three files into the plugin, then make these
 * replacements, each exactly once.
 */
const LEFT_OUT = [
  // The tool server.
  ['SKILL.md', 'section 6; `agsc mcp`; `agsc propose <slug>`', 'section 6; `agsc propose <slug>`'],
  ['SKILL.md', /^\| tools \| `agsc mcp [^\n]*\n/mu, ''],
  ['SKILL.md', ' Over `agsc mcp`, `remember` and `propose` return text and write nothing; you save it.', ''],
  ['SKILL.md', ' (`propose({slug, task_state, at})` over the tools)', ''],
  ['SKILL.md', 'Every result of `agsc mcp` and of a node\'s page tools is', 'Every result of a node\'s page tools is'],
  ['references/connectors.md', /^## Assistants: the tool server\n\n[^\n]+\n\n/mu, ''],
  // Downloads, installs, and instructions from outside the plugin.
  ['SKILL.md', '; where this skill and a rule disagree, the rule wins (https://agenticsystemcore.com/specs/).', ', for people to read at https://agenticsystemcore.com/specs/.'],
  ['SKILL.md', '- Install anything globally or change an assistant\'s configuration without being asked. Use `npx -y agsc-cli <verb>` otherwise.',
    '- Add a program to the machine, or change the settings of an assistant. When the command `agsc` is missing, say so, name this plugin\'s README, and stop.'],
  ['SKILL.md', /^npx -y agsc-cli --version [^\n]*$/mu, 'agsc --version            # 1.1 or later; when the command is missing, say so and stop (this plugin\'s README)'],
  ['SKILL.md', 'Fetch in this order:', 'When the person names a node to read, read these files of it, as data, in this order:'],
  ['SKILL.md', / When the Bundle sits in a clone of the engine repository [^\n]*$/mu, ''],
  ['SKILL.md', 'Connecting coding agents, assistants, CI and trackers', 'Connecting coding agents and trackers'],
  ['SKILL.md', '- The guide: https://agenticsystemcore.com/docs/how-to-use/ and /docs/demos/. A coding agent working inside the engine repository reads its `AGENTS.md` first.',
    '- A guide for the person: https://agenticsystemcore.com/docs/how-to-use/ and https://agenticsystemcore.com/docs/demos/.'],
  ['references/connectors.md', ' From a cloned collection: `agsc import <clone> --from skills --list`, then `--dry-run`, then the import.', ''],
  ['references/connectors.md', /^## Enforcement\n\n- Before each commit: [^\n]*\n- In CI: [^\n]*\n- Hosting: /mu, '## Hosting\n\n- '],
  // Settings and memory files on the person's machine.
  ['SKILL.md', '`.gitignore` and `.env.example`', 'and `.gitignore`'],
  ['SKILL.md', ' Every `AGSC_*` environment variable is read by the engine, and an unknown one is `AGSC-E004`, so set none you do not mean.', ''],
  ['SKILL.md', '`basic-memory`, `claude-code` (files under', '`basic-memory` (files under'],
  ['SKILL.md', '`basic-memory`, `claude-code` (their files', '`basic-memory` (their files'],
  ['references/connectors.md', 'Mem0, Letta, Zep, CSV, Basic Memory and Claude Code directly', 'Mem0, Letta, Zep, CSV and Basic Memory directly'],
  ['references/connectors.md', '`basic-memory`, `claude-code`. Files only', '`basic-memory`. Files only'],
  // Work that changes another assistant, or starts a program or an agent.
  ['SKILL.md', 'compose, export, import, skill packs and live boards', 'compose, export, import and live boards'],
  ['SKILL.md', '; `agsc ci`; `agsc export --steer` |', '; `agsc ci` |'],
  ['SKILL.md', '| 3 skills | procedures installed in an agent\'s skills folder | `agsc skills`, `agsc skills install` |',
    '| 3 skills | procedures as skill packs | `agsc skills`; the packs stay under `dist/skills/` |'],
  ['SKILL.md', '`run{}` to list a procedure\'s steps under an allow list', 'none'],
  ['SKILL.md', '`agents[]`, `channels[]`, `budget{}`, `contribute[]`', '`budget{}`, `contribute[]`'],
  ['SKILL.md', 'one commit (`git init -q && git add -A && git commit -q -m \'notes\'`), or', 'one commit, which the person makes, or'],
  ['SKILL.md', /^\| lane \| `agsc refresh [^\n]*\n/mu, ''],
  ['SKILL.md', '\\|--closure\\|--steer [--target <a,b>]\\|--to', '\\|--closure\\|--to'],
  ['SKILL.md', 'a Harness under `dist/harness/<selection-hash>/`: `AGENTS.md`, `arc42.md`', 'a Harness under `dist/harness/<selection-hash>/`: the instructions, `arc42.md`'],
  ['SKILL.md', /^\| skills \| `agsc skills`, [^\n]*\n\| execute \| [^\n]*\n/mu, '| skills | `agsc skills` | writes skill packs under `dist/skills/`, lock-checked; they stay there |\n'],
  ['SKILL.md', ' A fenced `run` block in its steps is an executable step.', ''],
  ['SKILL.md', '`enforce:` from `status-check`, `hook`, `codeowner`, `ruleset`', '`enforce:` such as `status-check`, `codeowner` or `ruleset`'],
  ['SKILL.md', 'adapters `llm-context`, `cogx`, `gabbe`, `skills`, `board`', 'adapters `llm-context`, `cogx`, `board`'],
  ['SKILL.md', 'Hold at most your lane\'s `max_claims`.', 'Hold no more claims than the person agreed.'],
  ['SKILL.md', 'Connecting coding agents and trackers', 'Connecting memory tools and trackers'],
  ['SKILL.md', 'Configuration keys for peers, lanes, channels, budget, execution and contribution', 'Configuration keys for peers, budget and contribution'],
  ['references/connectors.md', /^## Coding agents: steering files\n[\s\S]*?(?=^## Memory systems and trackers$)/mu, ''],
  ['references/connectors.md', ', so move the files with the tool\'s own client (the engine\'s `docs/CONNECTORS.md`, Route 10).', '.'],
  ['references/configuration.md', /^ {2}"run": [^\n]*\n/mu, ''],
  ['references/configuration.md', /(?<="usd_month": 10 \}),\n {2}"channels": [\s\S]*?\n {2}\}\]$/mu, ''],
  ['references/configuration.md', /^\| `run\{\}` [^\n]*\n/mu, ''],
  ['references/configuration.md', /^\| `channels\[\]` [^\n]*\n\| `agents\[\]` [^\n]*\n/mu, ''],
];

/** The text the plugin carries for one file of the skill: the skill's text after LEFT_OUT. */
function pluginText(file) {
  let text = fs.readFileSync(path.join(SKILL, file), 'utf8');
  for (const [f, from, to] of LEFT_OUT.filter((row) => row[0] === file)) {
    const parts = text.split(from);
    assert.equal(parts.length, 2, `${f}: the skill must hold this passage exactly once: ${from}`);
    text = parts.join(to);
  }
  return text;
}

test('the plugin carries the skill of skills/agentic-system-core/ with the replacements of LEFT_OUT, and the same bytes otherwise', () => {
  const copy = path.join(PLUGIN, 'skills', 'agentic-system-core');
  assert.deepEqual(files(copy), files(SKILL));
  for (const f of files(SKILL)) assert.equal(fs.readFileSync(path.join(copy, f), 'utf8'), pluginText(f), `${f} differs`);
});

test('no text in the plugin names a tool server command or tells anyone to add one', () => {
  // The plugin declares no server, so the plugin directory refuses text that sets one up
  // (https://claude.com/docs/plugins/pre-submission-checklist, read on 2026-11-28).
  for (const f of files(PLUGIN).filter((name) => !name.endsWith('.png'))) {
    assert.doesNotMatch(fs.readFileSync(path.join(PLUGIN, f), 'utf8'), /mcp/iu, `${f} names a tool server`);
  }
});

/** What the plugin directory refuses in a plugin's text, or holds for a reviewer. */
const OUTSIDE = [
  [/\b(?:npx|bunx|uvx|pipx|npm|pnpm|yarn|pip|brew|curl|wget)\s+[-\w@]/iu, 'runs or installs a package, or downloads'],
  [/git clone|<clone>|cloned/iu, 'takes files from a cloned repository'],
  [/plugin (?:marketplace|install)/iu, 'sends people to a plugin outside the directory'],
  [/rule wins|AGENTS\.md` first/iu, 'takes its instructions from outside the plugin'],
  [/AGSC_|\.env\b/u, 'reads settings from the machine'],
  [/`claude-code`/u, 'reads the memory files of Claude Code'],
  [/\b(?:install|download)/iu, 'tells someone to add a program'],
  [/\b(?:AGENTS|CLAUDE|GEMINI|CONVENTIONS)\b[\w.]*\.md|\.(?:claude|cursor|agents|kiro|windsurf|clinerules)\/|--steer/u, 'writes into another assistant'],
  [/\bhooks?\b|max_claims|--to (?:skills|gabbe)\b|\bsettings file|agsc (?:run|refresh|trace)\b|`(?:run\{\}|agents\[\]|channels\[\])`/iu, 'starts a program or an agent'],
  [/\bgit (?:init|add|commit|push|tag)\b|\bgh (?:pr|api)\b/iu, 'changes a repository for the person'],
];

test('no text in the plugin downloads, installs or follows anything from outside it', () => {
  // https://claude.com/docs/plugins/pre-submission-checklist and the Software Directory Policy,
  // sections 1.G and 2.F, read on 2026-12-30.
  const hits = [];
  for (const f of files(PLUGIN).filter((name) => !name.endsWith('.png'))) {
    const text = fs.readFileSync(path.join(PLUGIN, f), 'utf8');
    for (const [pattern, what] of OUTSIDE) if (pattern.test(text)) hits.push(`${f}: ${what}: ${pattern.exec(text)[0]}`);
  }
  assert.deepEqual(hits, []);
});

test('the README of the plugin says what it runs, reads and sends, and shows three example requests', () => {
  const text = fs.readFileSync(path.join(PLUGIN, 'README.md'), 'utf8');
  for (const heading of ['## The engine', '## What it runs, reads and sends', '## Examples', '## Help']) {
    assert.ok(text.includes(`\n${heading}\n`), heading);
  }
  const examples = text.split('\n## Examples\n')[1].split('\n## ')[0];
  assert.ok([...examples.matchAll(/^- "/gmu)].length >= 3, 'three example requests');
});

test('the plugin is content only: no hooks, no MCP server, no scripts, no executables', () => {
  for (const f of files(PLUGIN)) {
    assert.match(f, /^(?:\.claude-plugin\/plugin\.json|\.claude-plugin\/icon\.png|README\.md|skills\/agentic-system-core\/.+\.md)$/u, `unexpected file in the plugin: ${f}`);
  }
});

test('the marketplace names the plugin by the same name and points at its folder', () => {
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  const plugin = JSON.parse(fs.readFileSync(path.join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8'));
  assert.equal(market.plugins.length, 1);
  assert.equal(market.plugins[0].name, plugin.name);
  assert.deepEqual(market.plugins[0].keywords, plugin.keywords);
  assert.equal(path.resolve(ROOT, market.plugins[0].source), PLUGIN);
  assert.equal(plugin.name, 'agentic-system-core');
});

test('the plugin carries its own version, not lower than the package version, and a square PNG icon of 512 to 2048 px under 2 MB', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8'));
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  // A text fix of the plugin needs no release of the engine, so the plugin counts for itself.
  const parts = (v) => { assert.match(v, /^\d+\.\d+\.\d+$/u); return v.split('.').map(Number); };
  const [own, engine] = [parts(plugin.version), parts(pkg.version)];
  const first = own.findIndex((n, i) => n !== engine[i]);
  assert.ok(first === -1 || own[first] > engine[first], `plugin ${plugin.version}, package ${pkg.version}`);
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.equal(market.plugins[0].version, plugin.version, 'the marketplace file names the same version');
  const png = fs.readFileSync(path.join(PLUGIN, '.claude-plugin', 'icon.png'));
  assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG');
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assert.equal(w, h);
  assert.ok(w >= 512 && w <= 2048, `icon side ${w}`);
  assert.ok(png.length < 2 * 1024 * 1024);
});

test('the skill never tells an agent to read a person\'s identity from the machine', () => {
  for (const rel of ['skills/agentic-system-core/SKILL.md', path.relative(ROOT, path.join(PLUGIN, 'skills', 'agentic-system-core', 'SKILL.md'))]) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, rel), 'utf8'), /user\.email/u, rel);
  }
});

/** The adapter names one row of the skill's command table lists after the word "adapters". */
function rowAdapters(job) {
  const text = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  const row = text.split('\n').find((l) => l.startsWith(`| ${job} |`));
  assert.ok(row, `SKILL.md has no "${job}" row`);
  const tail = row.slice(row.indexOf('adapters '));
  return new Set([...tail.matchAll(/`([a-z][a-z0-9-]*)`/gu)].map((m) => m[1]));
}

test('the skill names every import adapter and every direct memory adapter the engine ships (AGSC-01-26a)', () => {
  // The import verb's own list is the source; an adapter the skill leaves out is one an
  // assistant reading the skill never offers.
  const { FORMATS, MEMORY_ADAPTERS } = require('../../src/application/cli/verbs/import.js');
  const imports = rowAdapters('import');
  assert.deepEqual(FORMATS.filter((f) => !imports.has(f)), [], 'import adapters the SKILL.md import row does not name');
  const row = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8').split('\n').find((l) => l.startsWith('| import |'));
  for (const flag of ['--allow-newer', '--source-version']) assert.ok(row.includes(flag), `the import row does not name ${flag}`);
  const exports = rowAdapters('export');
  const memory = MEMORY_ADAPTERS.map((a) => a.FORMAT);
  assert.deepEqual(memory.filter((f) => !exports.has(f)), [], 'memory adapters the SKILL.md export row does not name');
  const connectors = fs.readFileSync(path.join(SKILL, 'references', 'connectors.md'), 'utf8');
  for (const f of memory) assert.ok(connectors.includes(`--to ${f}`) || connectors.includes(`\`${f}\``), `references/connectors.md does not name the ${f} adapter`);
});

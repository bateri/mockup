#!/usr/bin/env node
// The repository's own checks (make check). In order:
//   syntax    every .js parses (node --check)
//   private   no personal data: a home directory that is not /Users/you, a path under the author's projects folder, and every
//             pattern in the untracked name list (see below)
//   english   no Turkish letter and no Turkish function word in any text file
//   pages     every file a page loads exists; every page of tools/moments.txt opens in headless Chrome with no
//             uncaught error, no console error, no failed load and no "no variant" warning
//   --push    (the pre-push hook) the same two scans over every object about to be pushed, not the working tree
//
// The name list: personal names (a username, a machine, a private project) must not be written into a public
// repository, not even as a list of what to look for. They live in `<git common dir>/maket-denylist`, one
// regular expression per line, shared by every worktree and never committed. Without it `make check` warns and
// the pre-push hook refuses to run.
//
// Usage: node tools/check.mjs [--only=syntax,private,english,pages] [--push]
import { execFileSync, spawn } from 'node:child_process';
import { serve } from './serve.mjs';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const push = args.includes('--push');
const only = (args.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const wants = name => !only.length || only.includes(name);
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const fails = [];
const fail = msg => { fails.push(msg); console.error('FAIL ' + msg); };

// ---- what is scanned -------------------------------------------------------------------------------------
// Turkish letters, built from code points so that this file holds none of them.
const TR_LETTERS = new RegExp('[' + ['e7', '11f', '131', '130', 'f6', '15f', 'fc', 'c7', '11e', 'd6', '15e', 'dc'].map(h => String.fromCharCode(parseInt(h, 16))).join('') + ']');
// Function words that no English text of ours uses, for Turkish written without its letters.
const TR_WORDS = /\b(ve|bir|ile|icin|gibi|olan|degil|veya|ama|sonra|yok|cok|daha|kadar|yeni|bugun|simdi|hangi|nasil)\b/i;
const PERSONAL = [
  [/\/Users\/(?!you\b)[\w.-]+/, 'a home directory that is not /Users/you'],
  [/~\/Projects\b/, 'a path under the author\'s projects folder'],
];
// Generated data, where a Turkish letter may be part of a font's own name.
const LETTERS_OK = new Set(['bateri/settings/font-features.js']);
const TEXT = /\.(js|mjs|html|css|md|txt|sh|json|py|rs|toml|yml|yaml)$|(^|\/)(Makefile|LICENSE|\.gitignore)$/;
const SKIP_WORDS = new Set(['tools/check.mjs', 'LICENSE', 'bateri/settings/fonts.js', 'bateri/settings/font-features.js', 'bateri/themes.js', 'bateri/settings/licenses/OFL.txt']);

function denylist() {
  let dir;
  try { dir = resolve(root, git('rev-parse', '--git-common-dir').trim()); } catch { return null; }
  const file = join(dir, 'maket-denylist');
  if (!existsSync(file)) return null;
  const lines = readFileSync(file, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  return lines.length ? new RegExp(lines.join('|'), 'i') : null;
}
const NAMES = denylist();

function scanText(path, text, report, label = path) {
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const at = `${label}:${i + 1}`;
    for (const [re, what] of PERSONAL) if (re.test(line)) report(`${at}: ${what}`);
    if (NAMES && NAMES.test(line)) report(`${at}: a name from the name list`);
    if (!LETTERS_OK.has(path) && TR_LETTERS.test(line)) report(`${at}: a Turkish letter`);
    if (!SKIP_WORDS.has(path) && TR_WORDS.test(line)) report(`${at}: a Turkish word (${line.match(TR_WORDS)[0]})`);
  });
}

// ---- syntax ----------------------------------------------------------------------------------------------
function trackedFiles() {
  return git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)
    .filter(f => existsSync(join(root, f)));
}
function checkSyntax() {
  for (const f of trackedFiles().filter(f => /\.(js|mjs)$/.test(f))) {
    try { execFileSync(process.execPath, ['--check', join(root, f)], { stdio: 'pipe' }); }
    catch (e) { fail(`${f}: ${String(e.stderr || e.message).split('\n').slice(0, 4).join(' | ')}`); }
  }
}

// ---- the working tree ------------------------------------------------------------------------------------
function checkTree(kinds) {
  if (!NAMES) console.warn('warning: no name list (<git common dir>/maket-denylist): personal names are not checked');
  for (const f of trackedFiles().filter(f => TEXT.test(f))) {
    const text = readFileSync(join(root, f), 'utf8');
    scanText(f, text, msg => {
      const isLetters = /Turkish/.test(msg);
      if ((isLetters && kinds.english) || (!isLetters && kinds.private)) fail(msg);
    });
  }
}

// ---- a push ----------------------------------------------------------------------------------------------
// The hook gets `<local ref> <local sha> <remote ref> <remote sha>` lines on stdin.
function checkPush() {
  if (!NAMES) { fail('no name list (<git common dir>/maket-denylist): the push is refused until it exists'); return; }
  const input = readFileSync(0, 'utf8').split('\n').filter(Boolean);
  const zero = /^0+$/;
  for (const line of input) {
    const [, local, , remote] = line.split(' ');
    if (zero.test(local)) continue;
    const range = zero.test(remote) ? [local, '--not', '--remotes'] : [`${remote}..${local}`];
    const objs = git('rev-list', '--objects', ...range).split('\n').filter(Boolean);
    const messages = git('log', '--format=%H%n%B%x00', ...range).split('\0');
    for (const m of messages) scanText('commit message', m, msg => fail(msg));
    for (const o of objs) {
      const [sha, ...rest] = o.split(' ');
      const path = rest.join(' ');
      if (!path || !TEXT.test(path)) continue;
      const buf = execFileSync('git', ['cat-file', 'blob', sha], { cwd: root, maxBuffer: 1 << 28 });
      if (buf.includes(0)) continue;
      scanText(path, buf.toString('utf8'), msg => fail(msg), `${path} (${sha.slice(0, 7)})`);
    }
  }
}

// ---- pages -----------------------------------------------------------------------------------------------
function moments() {
  return readFileSync(join(root, 'tools/moments.txt'), 'utf8').split('\n')
    .filter(l => l.trim() && !l.startsWith('#')).map(l => { const [name, url] = l.split('\t'); return { name, url }; });
}
function checkSources(list) {
  const seen = new Set();
  for (const { url } of list) {
    const file = url.replace(/^@SERVE@\//, '').replace(/[?#].*$/, '');
    if (seen.has(file)) continue;
    seen.add(file);
    if (!existsSync(join(root, file))) { fail(`tools/moments.txt: ${file} does not exist`); continue; }
    if (!file.endsWith('.html')) continue;
    const html = readFileSync(join(root, file), 'utf8');
    for (const m of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) {
      if (/^(https?:)?\/\//.test(m[1]) || /['+\s]/.test(m[1])) continue;   // a script that writes a script has the rest in its code
      if (!existsSync(join(root, dirname(file), m[1]))) fail(`${file}: ${m[1]} does not exist`);
    }
  }
  for (const { name, url } of list) {
    const v = url.match(/[?&]variant=([\w/-]+)/);
    if (v && !existsSync(join(root, variantFile(v[1])))) fail(`${name}: no variant file ${variantFile(v[1])}`);
    const pen = url.match(/[?&]pen=([\w-]+)/);
    if (pen && !existsSync(join(root, `${pen[1]}/${pen[1]}.js`))) fail(`${name}: no pen file ${pen[1]}/${pen[1]}.js`);
  }
}
function variantFile(v) { const [project, name] = v.split('/'); return `${project}/variants/${name}.js`; }

function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const c of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'google-chrome', 'chromium', 'chromium-browser']) {
    try { if (c.startsWith('/') ? existsSync(c) : execFileSync('which', [c], { stdio: 'pipe' })) return c; } catch { /* next */ }
  }
  throw new Error('no Chrome found: set CHROME');
}

async function openPages(list) {
  const server = list.some(m => m.url.startsWith('@SERVE@')) ? await serve(0) : null;   // a pen's page loads modules
  const profile = mkdtempSync(join(tmpdir(), 'maket-check-'));
  const chrome = spawn(chromePath(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--disable-gpu',
    '--allow-file-access-from-files', '--no-first-run', '--window-size=1280,860', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, no) => {
    let buf = '';
    const t = setTimeout(() => no(new Error('Chrome did not start')), 20000);
    chrome.stderr.on('data', d => { buf += d; const m = buf.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } });
    chrome.on('exit', () => no(new Error('Chrome exited')));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0;
  const waiting = new Map();
  const listeners = new Set();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) { const { ok, no } = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); }
    else for (const l of listeners) l(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    const n = ++id; waiting.set(n, { ok, no });
    ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });

  async function openOne({ name, url }) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const problems = [];
    let loaded;
    const done = new Promise(ok => { loaded = ok; });
    const on = m => {
      if (m.sessionId !== sessionId) return;
      const p = m.params || {};
      if (m.method === 'Runtime.exceptionThrown') problems.push('uncaught: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text).split('\n')[0]);
      else if (m.method === 'Runtime.consoleAPICalled') {
        const text = (p.args || []).map(a => a.value ?? a.description ?? '').join(' ');
        if (p.type === 'error' || p.type === 'assert') problems.push('console.error: ' + text);
        else if (p.type === 'warning' && /no variant/.test(text)) problems.push('console.warn: ' + text);
      } else if (m.method === 'Log.entryAdded' && p.entry.level === 'error') problems.push(`${p.entry.source}: ${p.entry.text} ${p.entry.url || ''}`);
      else if (m.method === 'Page.loadEventFired') loaded();
    };
    listeners.add(on);
    await send('Runtime.enable', {}, sessionId);
    await send('Log.enable', {}, sessionId);
    await send('Page.enable', {}, sessionId);
    await send('Page.navigate', { url: url.startsWith('@SERVE@') ? server.url + url.slice(7) : 'file://' + join(root, url) }, sessionId);
    await Promise.race([done, new Promise(r => setTimeout(r, 15000))]);
    await new Promise(r => setTimeout(r, 1500));
    listeners.delete(on);
    await send('Target.closeTarget', { targetId });
    for (const p of problems) fail(`${name} (${url}): ${p}`);
  }

  const queue = list.slice();
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await openOne(queue.shift()); }));
  ws.close();
  const gone = new Promise(ok => chrome.on('exit', ok));
  chrome.kill();
  await gone;
  if (server) await server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* a temp directory, left for the system */ }
}

// ---- run -------------------------------------------------------------------------------------------------
if (push) {
  checkPush();
} else {
  if (wants('syntax')) checkSyntax();
  if (wants('private') || wants('english')) checkTree({ private: wants('private'), english: wants('english') });
  if (wants('pages')) {
    const list = moments();
    checkSources(list);
    if (!fails.length || only.includes('pages')) await openPages(list);
  }
}
if (fails.length) { console.error(`\n${fails.length} problem(s)`); process.exit(1); }
console.log(push ? 'push ok' : 'check ok' + (only.length ? ` (${only.join(', ')})` : ''));

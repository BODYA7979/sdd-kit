#!/usr/bin/env node
// Launcher for running SDD Kit tools straight from GitHub with npx, without
// cloning the repo or opening Claude Code. Each subcommand runs the same
// script a checkout would run; this file only resolves paths and forwards
// arguments, exit codes and signals.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST_REPO = 'stasmarkov/sdd-kit';
export const PAGES_URL = 'https://stasmarkov.github.io/sdd-kit/';
export const NPX = `npx github:${DIST_REPO}`;
const SPEC_BOARD_CANDIDATES = [
  path.join(ROOT, 'src', 'skills', 'spec-board', 'scripts', 'spec-board.mjs'),
  path.join(ROOT, 'plugins', 'sdd-kit', 'skills', 'spec-board', 'scripts', 'spec-board.mjs'),
];
const INSTALLER = path.join(ROOT, 'install.sh');
// The built site: docs/ in the dist tree, site/.vitepress/dist in a source
// checkout. Without either, guide opens the published site (PAGES_URL).
const GUIDE_DIRS = [
  path.join(ROOT, 'docs'),
  path.join(ROOT, 'site', '.vitepress', 'dist'),
];
const CHECKOUT_SITE = path.join(ROOT, 'site', 'package.json');
const SITE_BASE = '/sdd-kit/';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const USAGE = `SDD Kit launcher (${readVersion()})

Usage: ${NPX} <command> [options]

Commands:
  spec-board [dirs...] [--serve | --out [file] | --json]
                 Kanban board of the specs under .ai/specs (default: live
                 server on http://127.0.0.1:4477). Example:
                   ${NPX} spec-board api/.ai/specs web/.ai/specs --serve
  install [install.sh flags]
                 Run the kit's install.sh (file-copy mode); --project installs
                 into the current directory. Needs bash, git, jq, Node 22+ and
                 npm 11 or 12 (npm 12 also needs: npx --allow-git=root ...).
                 Flags include --stack=<list|none>, --with=<add-ons> and --prune.
                 Examples:
                   ${NPX} install --project --dry-run
                   ${NPX} install --project --stack=laravel,nextjs
  guide [board]  Serve the docs site on a local port and open its home (or
                 the worked example's spec board) in your browser, or open
                 the published site when no built site is present.
                 Example:
                   ${NPX} guide
  help           Show this help.

Options:
  --version      Print the kit version.

Pin a release by adding a tag: ${NPX}#v${readVersion()} spec-board
Run "<command> --help" for command details, e.g. spec-board --help.
`;

function readVersion() {
  try {
    return fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
  } catch {
    return 'unknown';
  }
}

function exitCodeFor(code, signal) {
  if (typeof code === 'number') return code;
  const num = signal ? os.constants.signals[signal] : undefined;
  return num ? 128 + num : 1;
}

/**
 * Runs a child process with the caller's terminal and working directory and
 * resolves with its exit code. Ctrl+C reaches the child directly (same process
 * group), so the parent ignores SIGINT and waits for the child to finish its
 * own shutdown; SIGTERM/SIGHUP are forwarded explicitly.
 */
function run(command, args, { onMissing } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: 'inherit', cwd: process.cwd() });
    const forward = (sig) => () => {
      if (child.exitCode === null && child.signalCode === null) child.kill(sig);
    };
    const handlers = { SIGINT: () => {}, SIGTERM: forward('SIGTERM'), SIGHUP: forward('SIGHUP') };
    for (const [sig, fn] of Object.entries(handlers)) process.on(sig, fn);
    const cleanup = () => {
      for (const [sig, fn] of Object.entries(handlers)) process.off(sig, fn);
    };
    child.on('error', (err) => {
      cleanup();
      if (err && err.code === 'ENOENT' && onMissing) {
        process.stderr.write(`${onMissing}\n`);
      } else {
        process.stderr.write(`error: could not start ${command}: ${err && err.message ? err.message : err}\n`);
      }
      resolve(1);
    });
    child.on('exit', (code, signal) => {
      cleanup();
      resolve(exitCodeFor(code, signal));
    });
  });
}

export function runSpecBoard(args) {
  if (args.includes('-h') || args.includes('--help')) {
    process.stdout.write(`Via npx: ${NPX} spec-board [dirs...] [options]\n\n`);
  }
  const script = SPEC_BOARD_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!script) {
    process.stderr.write(
      `error: spec-board script not found. Looked for:\n  ${SPEC_BOARD_CANDIDATES.join('\n  ')}\n`,
    );
    return Promise.resolve(1);
  }
  return run(process.execPath, [script, ...args]);
}

function runInstall(args) {
  return run('bash', [INSTALLER, ...args], {
    onMissing: 'install needs bash (on Windows use Git Bash or WSL); or use the plugin: /plugin install sdd-kit@sdd-kit',
  });
}

function openInBrowser(file) {
  const opener =
    process.platform === 'darwin'
      ? ['open', [file]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', file]]
        : ['xdg-open', [file]];
  try {
    const child = spawn(opener[0], opener[1], { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch {
    // No opener available (headless machine); the printed path is enough.
  }
}

/**
 * Serves a static directory on 127.0.0.1 under SITE_BASE (and at the root), so
 * the site's absolute links work the same as on Pages.
 * @param {string} dir Directory with the built site.
 * @returns {Promise<http.Server>} Listening server (random free port).
 */
function serveStatic(dir) {
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    if (pathname.includes('\0')) {
      res.writeHead(400).end('Bad request');
      return;
    }
    if (pathname.startsWith(SITE_BASE)) pathname = `/${pathname.slice(SITE_BASE.length)}`;
    let file = path.join(dir, pathname);
    if (file !== dir && !file.startsWith(dir + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    try {
      if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    } catch {
      if (!path.extname(file)) file += '.html';
    }
    fs.readFile(file, (err, body) => {
      if (err) {
        res.writeHead(404, { 'content-type': MIME['.txt'] }).end('Not found');
        return;
      }
      res.writeHead(200, {
        'content-type': MIME[path.extname(file)] || 'application/octet-stream',
        'x-content-type-options': 'nosniff',
      }).end(body);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function runGuide(args) {
  const [target, ...rest] = args;
  if (target === '-h' || target === '--help') {
    process.stdout.write(`Usage: ${NPX} guide [board]\nServes the docs site on a local port and opens its home page (or the Pages site when the site is not present), or with "board" the worked example's spec board.\n`);
    return 0;
  }
  if (rest.length || (target !== undefined && target !== 'board')) {
    process.stderr.write(`Unknown guide target "${args.join(' ')}". Use: ${NPX} guide [board]\n`);
    return 2;
  }
  const page = target === 'board' ? 'example-board.html' : 'index.html';
  const dir = GUIDE_DIRS.find((candidate) => fs.existsSync(path.join(candidate, page)));
  if (!dir) {
    const url = target === 'board' ? `${PAGES_URL}example-board.html` : PAGES_URL;
    process.stdout.write(`${url}\n`);
    if (fs.existsSync(CHECKOUT_SITE)) {
      process.stderr.write('No built docs site in this checkout, so the published site opens. To serve this checkout: (cd site && npm ci && npm run build)\n');
    }
    openInBrowser(url);
    return 0;
  }
  const server = await serveStatic(dir);
  const url = `http://127.0.0.1:${server.address().port}${SITE_BASE}${target === 'board' ? page : ''}`;
  process.stdout.write(`${url}\nServing ${dir}. Press Ctrl-C to stop.\n`);
  openInBrowser(url);
  return new Promise((resolve) => {
    for (const signal of ['SIGINT', 'SIGTERM']) {
      process.once(signal, () => {
        server.close();
        resolve(0);
      });
    }
  });
}

export async function main(argv = process.argv.slice(2)) {
  const [command, ...args] = argv;
  switch (command) {
    case undefined:
    case 'help':
    case '-h':
    case '--help':
      process.stdout.write(USAGE);
      return 0;
    case '--version':
    case '-v':
      process.stdout.write(`${readVersion()}\n`);
      return 0;
    case 'spec-board':
      return runSpecBoard(args);
    case 'install':
      return runInstall(args);
    case 'guide':
      return runGuide(args);
    default:
      process.stderr.write(
        `Unknown command "${command}". Commands: spec-board, install, guide, help.\n` +
          `Example: ${NPX} spec-board --serve (run "${NPX} help" for all commands)\n`,
      );
      return 2;
  }
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  try {
    return pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      process.stderr.write(`error: ${err && err.message ? err.message : err}\n`);
      process.exit(1);
    },
  );
}

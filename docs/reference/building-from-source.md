# Building from source

For contributors to SDD Kit. Users install from the public distribution repo; see [INSTALLATION](installation.md).

Contributors build the distribution tree and plugin archives from the source repository with
`./build.sh`. It runs `./verify.sh` first, then writes one plugin archive per plugin to `dist/`.
`dist/` is gitignored: release artifacts are published to `stasmarkov/sdd-kit` by CI. There is no
single-file installer; use the `install.sh` in a clone of `stasmarkov/sdd-kit`, or
`npx github:stasmarkov/sdd-kit install`.

## What the installer does

1. **Merges, never replaces.** Files the kit does not own are never touched. Your own skills,
   agents, and settings stay as they are.
2. **Reports first.** It prints added / updated / removed counts and the paths before writing.
3. **Records a manifest.** `.claude/.framework-manifest` lists every installed file with its
   hash; `.claude/.framework-version` holds the version. The next run uses the manifest to
   update changed files and remove files the kit no longer ships.
4. **Removes retired files.** Files that 1.x installed but 2.0 dropped (merged agents,
   knowledge-graph scripts) are removed even when no manifest exists yet, when they are unchanged;
   edited copies are kept and listed.
5. **Keeps unowned files and the five newest backups.** An unowned file at a staged path (one the
   manifest does not list) is kept and the kit copy is not installed. A modified kit file is copied to
   `.claude/.framework-backups/<stamp>/` and replaced. On a 1.x upgrade (no manifest yet), a file that
   still matches a version a 1.x installer placed at that path counts as a kit file and is replaced
   the same way. The five newest backup folders are kept and older ones are pruned; pruning never
   follows a symlink and never deletes anything outside `.framework-backups/`. When
   `.framework-backups` is itself a symlink, the installer stops before changing anything rather than
   write backups outside `.claude/`.
6. **Merges hooks into `settings.json`** via `src/scripts/install-hooks.sh` (needs jq). A
   missing file is created; an existing one is backed up to `settings.json.backup.<timestamp>`
   and only the kit's own hook entries are replaced. Permissions, env, model, and your own
   hooks are preserved. Invalid JSON is left untouched and reported.
7. **Merges `context7` and `playwright` into `.mcp.json`** (project mode). Existing servers
   win on name conflicts. In user mode it prints the `claude mcp add` commands instead; see
   [MCP servers](mcp-servers.md).
8. **Creates project context when absent** (project mode only): `CLAUDE.md` from
   `src/CLAUDE.template.md`, `AGENTS.md` from `src/templates/AGENTS.template.md`, and
   `.claude/rules/` from `src/templates/rules/`. Existing files are never overwritten.
9. **Sets the spec-aware status line** (`scripts/statusline.sh`: active spec, task, model) only
   if `settings.json` has no `statusLine` yet.

Re-running the installer is the update path. Use `--dry-run` to see the diff first.

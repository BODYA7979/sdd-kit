# Mixing plugin and file-copy installs

Use this page when the kit loads twice: a plugin installed globally plus a file-copy install in a project. Check for it with `/hooks`, which lists each hook once per source.

A global plugin plus a project file-copy install double-loads the kit: skills, agents and hooks
appear from both, and the duplicate hooks run twice per tool call. Pick one mode per project.

To keep the file-copy install in a project, switch the plugins off there with `enabledPlugins` false
entries in `.claude/settings.json` (shared with the team) or `.claude/settings.local.json` (personal):

```json
{
  "enabledPlugins": {
    "sdd-kit-laravel-nextjs@sdd-kit": false,
    "sdd-kit@sdd-kit": false,
    "sdd-kit-laravel@sdd-kit": false,
    "sdd-kit-nextjs@sdd-kit": false,
    "sdd-kit-devenv@sdd-kit": false
  }
}
```

The preset and each of its four dependencies need their own entry, and so does every other `sdd-kit-*` add-on you installed globally (ops, design or a stack add-on). With the CLI, run
`claude plugin disable` for the preset before its dependencies, because disable refuses a plugin
another enabled plugin needs. The alternative is a file-copy-only machine: uninstall the plugins
(`/plugin uninstall sdd-kit@sdd-kit`, repeated for each add-on) and keep the project install.

Back to [Installing SDD Kit](installation.md#choose-a-mode).

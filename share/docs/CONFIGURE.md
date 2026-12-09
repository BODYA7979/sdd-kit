# Configure and tune

What to set after installing: settings files, hooks, the agent cap, permissions, unattended runs, auto mode, stack trust and CI logs.
The installer writes the kit's hooks and status line; tuning them, and setting the rest, is up to you. Nothing here is required to run `/sdd`.

Command to run first:

```
/framework-doctor
```

It checks the install and warns when a setting the workflows need is missing, such as the Read
rules for stack manifests (see [Stack trust](#stack-trust)).

## Where settings live

| File | Scope | Committed |
|------|-------|-----------|
| `~/.claude/settings.json` | You, in every project | No |
| `.claude/settings.json` | Everyone in this project | Yes |
| `.claude/settings.local.json` | You, in this project | No (Claude Code keeps it out of git) |

A more specific file wins over a broader one, and managed settings from your organization win
over all three. Put team rules (deny lists, `env` such as `SDD_KIT_PROTECTED_BRANCHES`) in the
project file and personal ones in the local or user file. A file-copy install writes its hooks
into the settings file of its scope; plugin mode takes them from the plugin instead.

## Hooks

The kit's core hooks block destructive commands and force pushes to main, check commit messages, scan written files for secrets and fetched content for prompt injection, and save session state across compaction. Stack add-ons can add a test-first hook and a lint hook. Some of them have an environment-variable switch; the
[hooks reference](https://github.com/stasmarkov/sdd-kit/blob/v4.6.0/share/hooks/README.md) lists each hook with its switch, or how to remove it.
Set a switch under `env` in a settings file. `"disableAllHooks": true` turns every hook off for a while. In plugin mode the
plugin's hooks apply to the whole session and cannot be edited, so use the switches or `"disableAllHooks": true`.

## Agent cap and effort

Every workflow stops starting agents at a cap and reports the checks it skipped as unavailable,
never as passed, with a relaunch line that raises the cap. Per run, `maxAgents` sets the cap, for
example `Workflow({ name: "sdd-kit:ship-feature", args: { spec: "<id>", maxAgents: 200 } })`; it and
the other cost arguments are in [Workflow() arguments](USAGE-EXAMPLES.md#running-workflows-directly). The default caps and the tier of each phase are under Models and
cost, linked at the end of this page.

## Permissions and sandboxing

**Permissions and sandboxing.** Permission mode and sandboxing depend on your machine and
threat model, so the kit does not force either. The installer writes no permission rules: a
`settings.json` it creates has empty `allow` and `deny` lists, and an existing one keeps its own.
The sandbox is optional: turn it on only if your gate check (`/lint --check` and `/run-tests`)
still passes with it on. Container-based environments are incompatible with the sandbox, and
commands you exclude from it run with full access. Filesystem sandboxing limits where Claude can
write; do not rely on network sandboxing as a security control. To opt in to a stricter
`defaultMode` or sandbox, set them in your own `settings.json`.

A conservative stack-neutral deny list to copy into your own `settings.json`, in plugin or
file-copy mode (a plugin's `settings.json` does not apply these keys; see
[plugin-mode.md](https://github.com/stasmarkov/sdd-kit/blob/v4.6.0/docs/reference/plugin-mode.md#limitation-no-plugin-permissions-or-env)):

```json
{
  "permissions": {
    "deny": [
      "Bash(rm -rf:*)",
      "Bash(git push --force:*)",
      "Bash(git push -f:*)",
      "Bash(git reset --hard:*)"
    ]
  }
}
```

## Unattended runs and auto mode

A background workflow pauses on every permission prompt nobody answers. For runs you leave
unattended, set this in your user settings (`~/.claude/settings.json`) or managed settings, so a
prompt becomes a denial that the run reports instead of a stall:

```json
{ "permissions": { "denyInsteadOfPrompting": true } }
```

If you use auto mode, describe your environment in the `autoMode` block of your user
settings: your source-control organizations, trusted domains and protected branches. Every
`autoMode` array you set (`environment`, `allow`, `soft_deny`, `hard_deny`) must include the
literal `"$defaults"`; an array without it replaces the built-in rules instead of adding to them.
`autoMode` is read only from user or managed settings, never from project settings, so a
repository cannot loosen it. `/auto-mode-setup`, a Claude Code command rather than a kit skill,
drafts the entries for you:

```json
{ "autoMode": { "environment": ["$defaults", "Source control: <your org>, trusted repos: <paths>", "Protected branches: main, master, develop"] } }
```

## Stack trust

A stack manifest (`stack.json`) is the only thing that makes a stack; `/new-stack` drafts one for your own stack. The kit's own stacks need no
approval. A manifest from anywhere else (a project or user `stacks/*.json`, or a third-party
plugin's `stack.json`) runs its gate commands only after you approve it with `/stack-trust`;
until then workflows report `not run (untrusted manifest)`. Fields and trust rules:
[stack-manifest.md](https://github.com/stasmarkov/sdd-kit/blob/v4.6.0/docs/reference/stack-manifest.md).

**Read rules for overlay stacks.** Workflows read four locations outside the project: the trust
store, the user stacks directory, the installed plugin list and the plugin cache that holds each
installed plugin's `stack.json`. Claude Code asks before such a read and a workflow agent cannot
answer, so until they are allowed every overlay stack manifest is treated as untrusted and its
gates are not run. `/stack-trust` offers to add exactly these rules to your user settings after
an approval, and `/framework-doctor` warns when one is missing:

```
Read(~/.claude/sdd-kit/trusted-stacks.json)
Read(~/.claude/stacks/**)
Read(~/.claude/plugins/installed_plugins.json)
Read(~/.claude/plugins/cache/**)
```

When `CLAUDE_CONFIG_DIR` points somewhere other than `~/.claude`, the last three name that
directory as an absolute path; the first is absolute when `$HOME` is not the home directory the
operating system's user database records, because the trust store always lives there and neither
`$HOME` nor `CLAUDE_CONFIG_DIR` moves it. `/stack-trust` prints the exact text.

## CI logs for /fix-ci

On GitHub, `/fix-ci` reads runs through `gh` (log in once with `gh auth login`), and on GitLab
through `glab` (`glab auth login`, or `glab auth login --hostname <host>` for a self-managed
host). Bitbucket has no first-party CLI, so for Bitbucket Pipelines it makes read-only API calls
with credentials from your environment, never from chat: `BITBUCKET_EMAIL` and
`BITBUCKET_API_TOKEN` (an Atlassian API token with the scopes `read:pipeline:bitbucket`,
`read:pullrequest:bitbucket` and `read:repository:bitbucket`), or `BITBUCKET_ACCESS_TOKEN` (a
repository or workspace access token with Pipelines, Pull requests and Repositories read). Grant
no write scope: a rerun stays a step you take in the Bitbucket UI. Without credentials, `/fix-ci`
asks you to paste the failing step's log, or runs the failing command locally with
`/fix-ci local "<failing command>"`.

Rare topics: [Models and cost](https://github.com/stasmarkov/sdd-kit/blob/v4.6.0/docs/reference/effort-guidelines.md) (default agent caps, model tiers and effort per phase), [multi-repo projects](https://github.com/stasmarkov/sdd-kit/blob/v4.6.0/docs/reference/multi-repo.md).

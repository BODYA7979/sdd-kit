---
title: Docs
layout: home
hero:
  name: SDD Kit
  text: Spec-driven development with Claude Code
  tagline: One front door, fixed pipelines, verified outcomes.
  actions:
    - { theme: brand, text: Get started, link: /reference/getting-started }
    - { theme: alt, text: Install, link: /reference/installation }
    - { theme: alt, text: Adopt on a project, link: /adopt }
features:
  - { title: One front door, details: "/sdd classifies the task, shows the route and waits for your yes.", link: /reference/getting-started#3-your-first-ticket-with-sdd }
  - { title: Spec first, details: "Acceptance criteria and must-not-change items you approve before any code.", link: /reference/specification-system }
  - { title: Verified outcomes, details: "Tests first, quality gates, adversarial review and an acceptance walk, in one report.", link: /reference/usage-examples }
  - { title: Worked example, details: "Hireboard: a job board built from an empty folder through each route.", link: /examples/job-board/README }
---

Install the kit, run your first spec-driven feature, then tune it to your project.

```
/plugin marketplace add stasmarkov/sdd-kit
/plugin install sdd-kit@sdd-kit
/sdd PROJ-123
```

## How it works

`/sdd` is the one entry point. It classifies your task into one route (trivial, bug, audit, decision, feature, shipped code or new app), shows the route and waits for your confirmation before launching anything.

The routes launch `simple-task` (trivial), `fix-bug` (bug), `security-audit` (audit), `tech-research` (decision, which ends in an ADR), `write-spec` then `ship-feature` (feature), `qa-and-docs` (shipped code) and `greenfield-build` (new app).

![The /sdd command classifies a task and sends it to one of seven routes: simple-task, fix-bug, security-audit, tech-research, write-spec then ship-feature, qa-and-docs or greenfield-build.](img/fig-1-routing.svg)

A new product starts with `/product-brief`, which writes the brief and a backlog of sliced work; `/sdd` takes the first slice to the new-app route.

A feature goes spec first: `/write-spec` writes the spec and you approve it. The `ship-feature` workflow then builds it tests first, runs the quality gates, checks the code against the spec, reviews it adversarially, fixes confirmed findings, walks the acceptance scenario and writes a report under `.ai/reports/`. The run never commits; you do.

![The feature pipeline runs from spec and your approval through build, gates, converge, review, fix, acceptance and report, then you commit.](img/fig-2-feature-pipeline.svg)

Your first run, step by step: [Getting started, section 3](reference/getting-started.md#3-your-first-ticket-with-sdd).

## Where to start

- New here: [Getting started](reference/getting-started.md)
- Launching on a real project: [Adopt: launch on a project](adopt.md)
- Install scopes and modes: [Installation](reference/installation.md)
- Settings, MCP servers and external skills: [Configure and tune](reference/configure.md), [MCP servers](reference/mcp-servers.md), [External skills and plugins](reference/skills-and-plugins.md)
- Something broke: [Troubleshooting](reference/troubleshooting.md)
- Every skill and agent: [Skills](reference/skills.md), [Agents](reference/agents.md)
- Usage scenarios and `Workflow()` arguments: [Usage examples](reference/usage-examples.md)
- Rare topics: [Plugin mode](reference/plugin-mode.md), [Multi-repo](reference/multi-repo.md), [Stack manifest](reference/stack-manifest.md), [Model tiers](reference/effort-guidelines.md), [Third-party components](reference/third-party.md)
- Try it in the browser: the [example spec board](examples/spec-board.md) and the [worked example](examples/job-board/README.md)

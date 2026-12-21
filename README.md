# pi-session-links

A [pi](https://github.com/badlogic/pi-mono) extension that tracks links from the current session and renders them in stacked, clickable rows below the editor.

```text
DD ◆ mri-monitor-workers vev-54z-7wr
PR ● api#604 web#612 ✔ api#598 ✕ web#590
```

## Features

- **Datadog dashboard links (`DD` row):**
  - Displayed on a dedicated row directly above the `PR` row.
  - Matches Datadog dashboard URLs (`/dashboard/<id>` and `/dashboard/<id>/<slug>`) across Datadog sites (`datadoghq.com`, `datadoghq.eu`, `ddog-gov.com`, `datad0g.com`) and ignores non-dashboard paths (such as `/dashboard/lists`, `/monitors/...`, `/logs`).
  - Displays the dashboard slug when available (falling back to the dashboard ID) as a clickable terminal hyperlink.
  - Deduplicates links by `host/id` while preserving the slug and keeping the latest URL query parameters.
- **GitHub PR links (`PR` row):**
  - Grouped by state: `● open`, `✔ merged`, `✕ closed`.
  - Labeled `repo#number` and sorted by repo name inside each state group, so PRs across multiple repos stay easy to tell apart.
  - Verified with `gh pr view` before appearing, so pasted or hypothetical numbers never show up.
  - PR states refresh automatically while the session runs.
- **Automatic discovery:**
  - Picks up links from the session transcript on startup, user input, assistant messages, tool results, and `gh pr list` for the current branch.
  - Each row shows up to 15 entries plus a `+n` overflow count and hides automatically when empty.
- **Interactive commands:**
  - `/prs` — pick a PR from this session (showing state icon, `repo#number`, and title) and open it in the browser.
  - `/pr-checks` — list the latest workflow runs of a PR (failures first, with workflow name, duration, and failure reason) and open one in the browser. Skips the PR picker when the session has only one PR.

## Install

```bash
pi install npm:pi-session-links
```

Or add a local checkout to `~/.pi/agent/settings.json`:

```json
{
  "extensions": ["/path/to/pi-session-links/index.ts"]
}
```

## Requirements

- The [`gh` CLI](https://cli.github.com), authenticated (required for GitHub PR validation, `/prs`, and `/pr-checks`).
- A terminal with OSC 8 hyperlink support for clickable links in the widget rows.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Forked from [marcoskichel/pi-session-prs](https://github.com/marcoskichel/pi-session-prs) by Marcos Kichel.

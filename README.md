# pi-session-links

A [pi](https://github.com/badlogic/pi-mono) extension that lists Datadog dashboard links and GitHub PRs from the current session below the editor. Datadog dashboard links appear on a dedicated `DD` row directly above the `PR` row. GitHub PRs are grouped by state (`● open`, `✔ merged`, `✕ closed`) and labeled `repo#number`. Labels are clickable. A PR url only counts once `gh pr view` confirms the PR exists, so pasted or hypothetical numbers never show up.

Links are picked up from the session transcript, user input, assistant messages, tool results, and `gh pr list` for the current branch. PR states refresh while the session runs.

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

## Usage

- Below the editor, the extension shows up to two rows (each up to 5 entries plus a `+n` overflow count):
  - `DD ◆ mri-monitor-workers vev-54z-7wr` — clickable Datadog dashboard links from this session.
  - `PR ● api#604 web#612 ✔ api#598 ✕ web#590` — clickable GitHub PR links grouped by state.
- `/prs` — pick a PR from this session and open it in the browser.
- `/pr-checks` — list the latest workflow runs of a PR (outcome, workflow, duration, failure reason; failures first) and open one in the browser. The PR dialog is skipped when the session has only one PR.

## Requirements

The [`gh` CLI](https://cli.github.com), authenticated.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Forked from [marcoskichel/pi-session-prs](https://github.com/marcoskichel/pi-session-prs) by Marcos Kichel.

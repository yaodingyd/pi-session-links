# Changelog

## 0.4.0

* Cap tracked Datadog dashboard and GitHub PR links to a recency queue of the latest 10 items per row (PR #9).

## 0.3.0

* Increase displayed items per row from 5 to 15 (PR #6).
* Require standard 3x3 Datadog dashboard ID format so placeholder URLs like `abc-123/my-dash` are ignored (PR #7).

## 0.2.1

* Update `README.md` with full documentation for grouped PR labels and Datadog dashboard links.

## 0.2.0

* Add a Datadog dashboard links row (`DD ◆ ...`) directly above the PR row below the editor.

## 0.1.0

* Initial release of `pi-session-links`, forked from [`marcoskichel/pi-session-prs`](https://github.com/marcoskichel/pi-session-prs) v1.1.2 by Marcos Kichel.

---

### Upstream history (`marcoskichel/pi-session-prs`)

## [1.1.2](https://github.com/marcoskichel/pi-session-prs/compare/pi-session-prs-v1.1.1...pi-session-prs-v1.1.2) (2026-08-24)


### Bug Fixes

* stop blocking /prs on a full PR state refresh ([#8](https://github.com/marcoskichel/pi-session-prs/issues/8)) ([fc248d4](https://github.com/marcoskichel/pi-session-prs/commit/fc248d468e3eae95bf72c867d976ad3449372408))

## [1.1.1](https://github.com/marcoskichel/pi-session-prs/compare/pi-session-prs-v1.1.0...pi-session-prs-v1.1.1) (2026-08-17)


### Bug Fixes

* republish to restore npm search indexing ([#6](https://github.com/marcoskichel/pi-session-prs/issues/6)) ([b7c99e9](https://github.com/marcoskichel/pi-session-prs/commit/b7c99e9d4bf9cefaef33ce1aa9a61395a6328e6f))

## [1.1.0](https://github.com/marcoskichel/pi-session-prs/compare/pi-session-prs-v1.0.0...pi-session-prs-v1.1.0) (2026-08-12)


### Features

* /pr-checks picker for a PR's latest workflow runs ([#4](https://github.com/marcoskichel/pi-session-prs/issues/4)) ([243820e](https://github.com/marcoskichel/pi-session-prs/commit/243820e26ba7dc2ca98edaa86f1a99f4a53ffb40))


### Bug Fixes

* run pi with --extension instead of rewriting settings.json ([#2](https://github.com/marcoskichel/pi-session-prs/issues/2)) ([5288a4f](https://github.com/marcoskichel/pi-session-prs/commit/5288a4f047666347d5c0221c9fe3f636499e886f))

## 1.0.0 (2026-08-11)


### Features

* session PR footer status and /prs picker ([3a9c1c9](https://github.com/marcoskichel/pi-session-prs/commit/3a9c1c93a3cd1762e6c288bd06f7e2148abbd99b))

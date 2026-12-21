import assert from "node:assert/strict";
import test from "node:test";

import {
	addDashboards,
	candidates,
	checkLabel,
	checks,
	type DatadogDashboards,
	dashboardCandidates,
	format,
	formatDashboards,
	formatLines,
	type Prs,
	type State,
} from "./core.ts";

const url = (n: number) =>
	`https://github.com/ExodusMovement/qa-agents/pull/${n}`;
const plain = (t: string) => t;

function make(entries: [number, State][]): Prs {
	const prs: Prs = new Map();
	for (const [n, state] of entries)
		prs.set(url(n), { number: n, title: `pr ${n}`, state });
	return prs;
}

test("checks sorts failures first, then running, and survives junk", () => {
	const json = JSON.stringify([
		{ name: "lint", bucket: "pass" },
		{ name: "e2e", bucket: "pending" },
		{ name: "build", bucket: "fail" },
		{ name: "docs", bucket: "skipping" },
		{ bucket: "fail" },
	]);
	assert.deepEqual(
		checks(json).map((c) => c.name),
		["build", "e2e", "lint", "docs"],
	);
	assert.deepEqual(checks("not json"), []);
});

test("checkLabel shows outcome, workflow, duration and failure reason", () => {
	assert.equal(
		checkLabel({
			name: "build",
			workflow: "CI",
			bucket: "fail",
			state: "FAILURE",
			link: "https://github.com/o/r/actions/runs/1",
			description: "exit code 1",
			startedAt: "2024-01-01T00:00:00Z",
			completedAt: "2024-01-01T00:01:12Z",
		}),
		"✕ build (CI) — failure · 1m12s · exit code 1",
	);
});

test("checkLabel times a running check against now", () => {
	assert.equal(
		checkLabel(
			{
				name: "e2e",
				workflow: "e2e",
				bucket: "pending",
				state: "IN_PROGRESS",
				link: "https://github.com/o/r/actions/runs/2",
				startedAt: "2024-01-01T00:00:00Z",
			},
			Date.parse("2024-01-01T00:00:30Z"),
		),
		"● e2e — in_progress · 30s",
	);
});

test("candidates dedupes pull urls and ignores other paths", () => {
	assert.deepEqual(candidates(`opened ${url(604)} and ${url(604)} again`), [
		url(604),
	]);
	assert.deepEqual(
		candidates("https://github.com/o/r/issues/5 nothing here"),
		[],
	);
});

test("format returns undefined when there is nothing to show", () => {
	assert.equal(format(new Map(), plain), undefined);
});

test("format groups by state, open first, ascending inside a group", () => {
	const prs = make([
		[590, "CLOSED"],
		[598, "MERGED"],
		[612, "OPEN"],
		[604, "OPEN"],
	]);
	assert.equal(
		format(prs, plain),
		"PR ● qa-agents#604 qa-agents#612 ✔ qa-agents#598 ✕ qa-agents#590",
	);
});

test("format drops the least interesting states on overflow and counts the rest", () => {
	const prs = make([
		[590, "CLOSED"],
		[598, "MERGED"],
		[612, "OPEN"],
		[604, "OPEN"],
		...Array.from({ length: 12 }, (_, i): [number, State] => [
			700 + i,
			"CLOSED",
		]),
	]);
	const closedShown = Array.from(
		{ length: 11 },
		(_, i) => `qa-agents#${700 + i}`,
	).join(" ");
	assert.equal(
		format(prs, plain),
		`PR ● qa-agents#604 qa-agents#612 ✔ qa-agents#598 ✕ qa-agents#590 ${closedShown} +1`,
	);
});

test("paint wraps each state group, never the whole line", () => {
	const prs = make([
		[590, "CLOSED"],
		[598, "MERGED"],
		[604, "OPEN"],
	]);
	assert.equal(
		format(prs, plain, (color, t) => `<${color}>${t}</>`),
		"PR <success>● qa-agents#604</> <accent>✔ qa-agents#598</> <error>✕ qa-agents#590</>",
	);
});

test("format names the repo of each PR and groups repos inside a state", () => {
	const prs: Prs = new Map([
		[
			"https://github.com/o/web/pull/3",
			{ number: 3, title: "", state: "OPEN" },
		],
		[
			"https://github.com/o/api/pull/9",
			{ number: 9, title: "", state: "OPEN" },
		],
		[
			"https://github.com/o/web/pull/1",
			{ number: 1, title: "", state: "OPEN" },
		],
		[
			"https://github.com/o/api/pull/2",
			{ number: 2, title: "", state: "MERGED" },
		],
	]);
	assert.equal(format(prs, plain), "PR ● api#9 web#1 web#3 ✔ api#2");
});

test("dashboardCandidates matches Datadog dashboard URLs and ignores other paths", () => {
	const text = [
		"https://app.datadoghq.com/dashboard/uw6-2w9-y3d/mri-monitor-workers?fromUser=false&live=true\\n2:",
		"<https://app.datadoghq.com/dashboard/2fi-p6k-mvv|The dashboard>",
		"(https://ddstaging.datadoghq.com/dashboard/7ya-gpu-sfq/api-edge-services?from_ts=1).",
		"https://app.datadoghq.eu/dashboard/abc-123-def/eu-dash,",
		"https://dd.datad0g.com/dashboard/xyz-987-qwe",
		"https://app.datadoghq.com/dashboard/abc-123/my-dash?tile_focus=12345",
		"https://app.datadoghq.com/dashboard/abc-def-ghij/too-long",
		"https://app.datadoghq.com/dashboard/abc-def-ghi-jkl/four-parts",
		"https://app.datadoghq.com/dashboard/lists",
		"https://app.datadoghq.com/dashboard/lists/manual/123",
		"https://app.datadoghq.com/monitors/12345",
		"https://app.datadoghq.com/logs?query=foo",
	].join(" ");
	assert.deepEqual(dashboardCandidates(text), [
		{
			id: "uw6-2w9-y3d",
			slug: "mri-monitor-workers",
			url: "https://app.datadoghq.com/dashboard/uw6-2w9-y3d/mri-monitor-workers?fromUser=false&live=true",
		},
		{
			id: "2fi-p6k-mvv",
			slug: undefined,
			url: "https://app.datadoghq.com/dashboard/2fi-p6k-mvv",
		},
		{
			id: "7ya-gpu-sfq",
			slug: "api-edge-services",
			url: "https://ddstaging.datadoghq.com/dashboard/7ya-gpu-sfq/api-edge-services?from_ts=1",
		},
		{
			id: "abc-123-def",
			slug: "eu-dash",
			url: "https://app.datadoghq.eu/dashboard/abc-123-def/eu-dash",
		},
		{
			id: "xyz-987-qwe",
			slug: undefined,
			url: "https://dd.datad0g.com/dashboard/xyz-987-qwe",
		},
	]);
});

test("addDashboards dedupes by host and id while preserving slug", () => {
	const dashboards: DatadogDashboards = new Map();
	assert.equal(
		addDashboards(
			dashboards,
			"https://app.datadoghq.com/dashboard/uw6-2w9-y3d?from_ts=1",
		),
		true,
	);
	assert.equal(
		addDashboards(
			dashboards,
			"https://app.datadoghq.com/dashboard/uw6-2w9-y3d/mri-monitor-workers?from_ts=2",
		),
		true,
	);
	assert.equal(
		addDashboards(
			dashboards,
			"https://app.datadoghq.com/dashboard/uw6-2w9-y3d/mri-monitor-workers?from_ts=2",
		),
		false,
	);
	assert.equal(
		addDashboards(
			dashboards,
			"https://app.datadoghq.com/dashboard/uw6-2w9-y3d?from_ts=3",
		),
		true,
	);
	assert.equal(dashboards.size, 1);
	assert.deepEqual(dashboards.get("app.datadoghq.com/uw6-2w9-y3d"), {
		id: "uw6-2w9-y3d",
		slug: "mri-monitor-workers",
		url: "https://app.datadoghq.com/dashboard/uw6-2w9-y3d?from_ts=3",
	});
});

test("formatDashboards formats labels, accent color, and overflow", () => {
	assert.equal(formatDashboards(new Map(), plain), undefined);
	const dashboards: DatadogDashboards = new Map();
	for (let i = 1; i <= 16; i++) {
		const n = String(i).padStart(2, "0");
		addDashboards(
			dashboards,
			i === 2
				? `https://app.datadoghq.com/dashboard/a${n}-b${n}-c${n}`
				: `https://app.datadoghq.com/dashboard/a${n}-b${n}-c${n}/dash-${i}`,
		);
	}
	const expected = Array.from({ length: 15 }, (_, idx) => {
		const i = idx + 1;
		return i === 2 ? "a02-b02-c02" : `dash-${i}`;
	}).join(" ");
	assert.equal(
		formatDashboards(dashboards, plain, (color, t) => `<${color}>${t}</>`),
		`DD <accent>◆ ${expected}</> +1`,
	);
});

test("formatLines places Datadog row above PR row and omits empty rows", () => {
	const dashboards: DatadogDashboards = new Map();
	addDashboards(
		dashboards,
		"https://app.datadoghq.com/dashboard/uw6-2w9-y3d/mri-monitor-workers",
	);
	const prs = make([[604, "OPEN"]]);

	assert.deepEqual(formatLines(new Map(), new Map(), plain), []);
	assert.deepEqual(formatLines(dashboards, new Map(), plain), [
		"DD ◆ mri-monitor-workers",
	]);
	assert.deepEqual(formatLines(new Map(), prs, plain), ["PR ● qa-agents#604"]);
	assert.deepEqual(formatLines(dashboards, prs, plain), [
		"DD ◆ mri-monitor-workers",
		"PR ● qa-agents#604",
	]);
});

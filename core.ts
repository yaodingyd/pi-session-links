/** Pure helpers, kept free of pi imports so test.ts can run under tsx. */
export const PR_URL = /https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/g;
export const DD_DASHBOARD_URL =
	/https:\/\/(?:[a-z0-9-]+\.)?(?:datadoghq\.(?:com|eu)|ddog-gov\.com|datad0g\.com)\/dashboard\/([a-z0-9]{3}-[a-z0-9]{3}-[a-z0-9]{3})(?![a-z0-9-])(?:\/([a-z0-9._~-]+))?(?:\?[^\s"'`<>|\\)\]}]+)?/gi;
export const MAX_LINKS = 10;

function lastKey<K>(map: Map<K, unknown>): K | undefined {
	let last: K | undefined;
	for (const key of map.keys()) last = key;
	return last;
}

function trimQueue<K, V>(map: Map<K, V>, max: number): void {
	while (map.size > max) {
		const oldest = map.keys().next().value;
		if (oldest === undefined) break;
		map.delete(oldest);
	}
}

export interface DatadogDashboard {
	id: string;
	slug?: string;
	url: string;
}

/** `${host}/${id}` -> dashboard */
export type DatadogDashboards = Map<string, DatadogDashboard>;

export type State = "OPEN" | "MERGED" | "CLOSED";

export interface Pr {
	number: number;
	title: string;
	state: State;
}

/** url -> pr */
export type Prs = Map<string, Pr>;

/** Display order: open work first, then landed, then abandoned. */
export const STATES: State[] = ["OPEN", "MERGED", "CLOSED"];
export type Color = "success" | "accent" | "error";
export const STYLE: Record<State, { icon: string; color: Color }> = {
	OPEN: { icon: "●", color: "success" },
	MERGED: { icon: "✔", color: "accent" },
	CLOSED: { icon: "✕", color: "error" },
};

/** One row of `gh pr checks --json ...` — a workflow job on the PR's head commit. */
export interface Check {
	name: string;
	state: string;
	bucket: string;
	link: string;
	workflow?: string;
	description?: string;
	startedAt?: string;
	completedAt?: string;
}

/** Failures first: that is the only reason anyone opens this picker. */
const BUCKETS = ["fail", "pending", "pass", "cancel", "skipping"];
const BUCKET_ICON: Record<string, string> = {
	fail: "✕",
	pending: "●",
	pass: "✔",
	cancel: "⊘",
	skipping: "○",
};

function duration(from?: string, to?: string): string {
	const start = from ? Date.parse(from) : Number.NaN;
	const end = to ? Date.parse(to) : Number.NaN;
	if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "";
	const s = Math.round((end - start) / 1000);
	return s < 60
		? `${s}s`
		: `${Math.floor(s / 60)}m${String(s % 60).padStart(2, "0")}s`;
}

/** Sorted so the picker reads top-down: broken, running, then the boring ones. */
export function checks(stdout: string): Check[] {
	let parsed: unknown;
	try {
		parsed = JSON.parse(stdout);
	} catch {
		return [];
	}
	if (!Array.isArray(parsed)) return [];
	return (parsed as Check[])
		.filter((c) => c?.name)
		.sort(
			(a, b) =>
				BUCKETS.indexOf(a.bucket) - BUCKETS.indexOf(b.bucket) ||
				a.name.localeCompare(b.name),
		);
}

/** Everything worth knowing before pressing enter: outcome, job, workflow, time, error. */
export function checkLabel(c: Check, now: number = Date.now()): string {
	const icon = BUCKET_ICON[c.bucket] ?? "·";
	const workflow =
		c.workflow && c.workflow !== c.name ? ` (${c.workflow})` : "";
	const took =
		duration(c.startedAt, c.completedAt) ||
		(c.bucket === "pending"
			? duration(c.startedAt, new Date(now).toISOString())
			: "");
	const state = c.state ? c.state.toLowerCase() : c.bucket;
	const tail = [state, took, c.description].filter(Boolean).join(" · ");
	return `${icon} ${c.name}${workflow} — ${tail}`;
}

export function candidates(text: string): string[] {
	const seen = new Set<string>();
	for (const url of text.match(PR_URL) ?? []) {
		seen.delete(url);
		seen.add(url);
	}
	return [...seen];
}

function trimTrailingPunctuation(value: string): string {
	return value.replace(/[.,;:!?]+$/, "");
}

export function dashboardCandidates(text: string): DatadogDashboard[] {
	const found = new Map<string, DatadogDashboard>();
	for (const match of text.matchAll(DD_DASHBOARD_URL)) {
		const url = trimTrailingPunctuation(match[0]);
		const id = match[1];
		const rawSlug = match[2];
		const slug = rawSlug ? trimTrailingPunctuation(rawSlug) : undefined;
		if (!id) continue;
		found.delete(url);
		found.set(url, { id, slug: slug || undefined, url });
	}
	return [...found.values()];
}

export function dashboardKey(dashboard: DatadogDashboard): string {
	return `${new URL(dashboard.url).host.toLowerCase()}/${dashboard.id.toLowerCase()}`;
}

export function dashboardLabel(dashboard: DatadogDashboard): string {
	return dashboard.slug || dashboard.id;
}

export function addDashboards(
	dashboards: DatadogDashboards,
	text: string,
	max: number = MAX_LINKS,
): boolean {
	let changed = false;
	for (const candidate of dashboardCandidates(text)) {
		const key = dashboardKey(candidate);
		const existing = dashboards.get(key);
		const slug = candidate.slug ?? existing?.slug;
		const same =
			existing &&
			lastKey(dashboards) === key &&
			candidate.url === existing.url &&
			slug === existing.slug;
		if (same) continue;
		dashboards.delete(key);
		dashboards.set(key, {
			id: existing?.id ?? candidate.id,
			slug,
			url: candidate.url,
		});
		trimQueue(dashboards, max);
		changed = true;
	}
	return changed;
}

export function addPr(
	prs: Prs,
	url: string,
	pr: Pr,
	max: number = MAX_LINKS,
): boolean {
	const existing = prs.get(url);
	prs.delete(url);
	prs.set(url, pr);
	trimQueue(prs, max);
	if (!existing) return true;
	return (
		existing.state !== pr.state ||
		existing.title !== pr.title ||
		existing.number !== pr.number
	);
}

export function formatDashboards(
	dashboards: DatadogDashboards,
	link: (text: string, url: string) => string,
	paint: (color: Color, text: string) => string = (_c, t) => t,
): string | undefined {
	if (dashboards.size === 0) return undefined;
	const shown = [...dashboards.values()].slice(-MAX_LINKS);
	const links = shown.map((d) => link(dashboardLabel(d), d.url)).join(" ");
	return `DD ${paint("accent", `◆ ${links}`)}`;
}

export function repo(url: string): string {
	return url.split("/")[4] ?? "";
}

/** `repo#123`, so PRs from different repos in one session stay distinguishable. */
export function label(url: string, pr: Pr): string {
	return `${repo(url)}#${pr.number}`;
}

export function sorted(prs: Prs): [string, Pr][] {
	return [...prs].sort(
		(a, b) =>
			STATES.indexOf(a[1].state) - STATES.indexOf(b[1].state) ||
			repo(a[0]).localeCompare(repo(b[0])) ||
			a[1].number - b[1].number,
	);
}

export function format(
	prs: Prs,
	link: (text: string, url: string) => string,
	paint: (color: Color, text: string) => string = (_c, t) => t,
): string | undefined {
	if (prs.size === 0) return undefined;
	const shown = sorted(new Map([...prs].slice(-MAX_LINKS)));

	const groups = STATES.map((state) => {
		const members = shown.filter(([, pr]) => pr.state === state);
		if (members.length === 0) return "";
		const links = members
			.map(([url, pr]) => link(label(url, pr), url))
			.join(" ");
		return paint(STYLE[state].color, `${STYLE[state].icon} ${links}`);
	}).filter(Boolean);

	return `PR ${groups.join(" ")}`;
}

export function formatLines(
	dashboards: DatadogDashboards,
	prs: Prs,
	link: (text: string, url: string) => string,
	paint: (color: Color, text: string) => string = (_c, t) => t,
): string[] {
	return [
		formatDashboards(dashboards, link, paint),
		format(prs, link, paint),
	].filter((line): line is string => line !== undefined);
}

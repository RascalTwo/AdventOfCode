// Turns a day's recording parts into a scheduled YouTube video. Run with `npx tsx scripts/youtube.ts <command>`.
// The publish-solve-video skill (.claude/skills/publish-solve-video/SKILL.md) drives it step by step.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
import { youtube, auth as gauth } from '@googleapis/youtube';

const STATE = path.join(os.homedir(), '.agents', 'state', 'aoc-youtube');
const SECRET = path.join(STATE, 'client_secret.json');
const TOKEN = path.join(STATE, 'token.json');
const SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.force-ssl'];
const VIDEO_EXT = /\.(mkv|mp4|mov|flv)$/i;
const OUTPUTS = new Set(['joined.mkv', 'video.mkv']);

/** The day's inbox, `<AOC_RECORDINGS_DIR>/<year>/<DD>`, the root set in the repo's .env. */
export function inbox(year: string, day: string, root = process.env.AOC_RECORDINGS_DIR) {
	if (!root) throw new Error('AOC_RECORDINGS_DIR is not set: add it to .env (see .env.example)');
	if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(day)) throw new Error(`expected <year> <day>, got "${year}" "${day}"`);
	return path.join(root, year, day.padStart(2, '0'));
}

function run(cmd: string, args: string[]) {
	return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
}

/** OBS names parts by start time (YYYY-MM-DD hh-mm-ss), so name order is recording order. */
export function listParts(dir: string) {
	return fs.readdirSync(dir).filter(f => VIDEO_EXT.test(f) && !OUTPUTS.has(f)).sort().map(f => path.join(dir, f));
}

/** One line of an ffmpeg concat list; single quotes inside the path are escaped the way ffmpeg expects. */
export function concatLine(file: string) {
	return `file '${file.replace(/\\/g, '/').replace(/'/g, `'\\''`)}'`;
}

/** Codec, size and audio rate per stream: parts can only be stream-copied together when these match. */
function streamShape(file: string) {
	return run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,sample_rate,channels', '-of', 'csv=p=0', file]).trim();
}

function join(dir: string) {
	const parts = listParts(dir);
	if (!parts.length) throw new Error(`no video parts in ${dir}`);
	const shapes = new Set(parts.map(streamShape));
	// shortcut: mismatched parts stop here instead of re-encoding; add a concat-filter re-encode if this ever fires.
	if (shapes.size > 1) throw new Error(`parts have different codecs or sizes, so they can't be joined losslessly:\n${[...shapes].join('\n---\n')}`);
	const list = path.join(dir, 'parts.txt');
	fs.writeFileSync(list, parts.map(concatLine).join('\n') + '\n');
	const out = path.join(dir, 'joined.mkv');
	run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-map', '0', '-c', 'copy', out]);
	fs.rmSync(list);
	console.log(JSON.stringify({ parts, joined: out }, null, 2));
}

/** Embeds the SRT as a soft English subtitle track; video.mkv replaces joined.mkv. */
function mux(dir: string, srt: string) {
	const joined = path.join(dir, 'joined.mkv');
	const out = path.join(dir, 'video.mkv');
	run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', joined, '-i', srt, '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'srt', '-metadata:s:s:0', 'language=eng', out]);
	fs.rmSync(joined);
	console.log(JSON.stringify({ video: out }, null, 2));
}

/** The UTC instant of `hour`:00 on the day after `now`, both in time zone `tz` (default: this machine's). */
export function nextDayAt(hour: number, now = new Date(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone) {
	const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
	const guess = Date.UTC(ymd[0], ymd[1] - 1, ymd[2] + 1, hour);
	const wall = new Date(new Date(guess).toLocaleString('en-US', { timeZone: tz })).getTime() - new Date(new Date(guess).toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
	return new Date(guess - wall);
}

function client() {
	const { installed } = JSON.parse(fs.readFileSync(SECRET, 'utf8'));
	return new gauth.OAuth2(installed.client_id, installed.client_secret);
}

/** Loopback OAuth: opens the browser, catches the redirect on 127.0.0.1, saves the refresh token. */
async function login() {
	const oauth = client();
	const server = http.createServer();
	await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
	const redirect = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
	const url = oauth.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: SCOPES, redirect_uri: redirect });
	console.log(`Sign in with the account that owns the channel:\n${url}`);
	spawn('cmd', ['/c', 'start', '""', url.replace(/&/g, '^&')], { stdio: 'ignore', detached: true }).unref();
	const code = await new Promise<string>((resolve, reject) => server.on('request', (req, res) => {
		const params = new URL(req.url ?? '/', redirect).searchParams;
		res.end(params.get('code') ? 'Signed in. You can close this tab.' : `Sign-in failed: ${params.get('error')}`);
		server.close();
		const c = params.get('code');
		c ? resolve(c) : reject(new Error(params.get('error') ?? 'no code'));
	}));
	const { tokens } = await oauth.getToken({ code, redirect_uri: redirect });
	fs.writeFileSync(TOKEN, JSON.stringify(tokens, null, 2), { mode: 0o600 });
	console.log(`Saved ${TOKEN}`);
}

function api() {
	const oauth = client();
	oauth.setCredentials(JSON.parse(fs.readFileSync(TOKEN, 'utf8')));
	oauth.on('tokens', t => fs.writeFileSync(TOKEN, JSON.stringify({ ...JSON.parse(fs.readFileSync(TOKEN, 'utf8')), ...t }, null, 2), { mode: 0o600 }));
	return youtube({ version: 'v3', auth: oauth });
}

async function playlistId(yt: ReturnType<typeof api>, title: string) {
	let pageToken: string | undefined;
	do {
		const { data } = await yt.playlists.list({ part: ['snippet'], mine: true, maxResults: 50, pageToken });
		const hit = data.items?.find(p => p.snippet?.title === title);
		if (hit?.id) return hit.id;
		pageToken = data.nextPageToken ?? undefined;
	} while (pageToken);
	const { data } = await yt.playlists.insert({ part: ['snippet', 'status'], requestBody: { snippet: { title }, status: { privacyStatus: 'public' } } });
	return data.id!;
}

async function upload(o: Record<string, string>) {
	for (const k of ['file', 'title', 'description', 'captions', 'playlist']) if (!o[k]) throw new Error(`--${k} is required`);
	const yt = api();
	const publishAt = (o['publish-at'] ? new Date(o['publish-at']) : nextDayAt(12)).toISOString();
	const { data: video } = await yt.videos.insert({
		part: ['snippet', 'status'],
		requestBody: {
			snippet: { title: o.title, description: fs.readFileSync(o.description, 'utf8'), tags: o.tags?.split(','), categoryId: '28', defaultLanguage: 'en', defaultAudioLanguage: 'en' },
			status: { privacyStatus: 'private', publishAt, selfDeclaredMadeForKids: false },
		},
		media: { body: fs.createReadStream(o.file) },
	});
	const videoId = video.id!;
	console.error(`uploaded ${videoId}`);
	// The video exists from here on: name the failed step so it's finished by hand, not re-uploaded.
	let step = 'captions';
	let pid: string;
	try {
		await yt.captions.insert({ part: ['snippet'], requestBody: { snippet: { videoId, language: 'en', name: 'English' } }, media: { body: fs.createReadStream(o.captions) } });
		step = 'playlist';
		pid = await playlistId(yt, o.playlist);
		await yt.playlistItems.insert({ part: ['snippet'], requestBody: { snippet: { playlistId: pid, resourceId: { kind: 'youtube#video', videoId } } } });
	} catch (e) {
		throw new Error(`video ${videoId} uploaded, but the ${step} step failed (do it by hand, don't re-upload): ${(e as Error).message}`);
	}
	console.log(JSON.stringify({ videoId, url: `https://youtu.be/${videoId}`, publishAt, playlistId: pid }, null, 2));
}

function selftest() {
	assert.equal(inbox('2026', '1', 'X:\\Rec'), path.join('X:\\Rec', '2026', '01'));
	assert.throws(() => inbox('2026', '1', ''), /AOC_RECORDINGS_DIR/);
	assert.equal(concatLine(`X:\\Rec\\it's.mkv`), `file 'X:/Rec/it'\\''s.mkv'`);
	const ny = 'America/New_York';
	// Dec 1 evening in New York (EST, UTC-5) → Dec 2 12:00 EST = 17:00Z
	assert.equal(nextDayAt(12, new Date('2026-12-02T03:00:00Z'), ny).toISOString(), '2026-12-02T17:00:00.000Z');
	// Across the DST change (2027-03-14): Mar 13 → Mar 14 12:00 EDT (UTC-4) = 16:00Z
	assert.equal(nextDayAt(12, new Date('2027-03-13T18:00:00Z'), ny).toISOString(), '2027-03-14T16:00:00.000Z');
	console.log('selftest ok');
}

function flags(args: string[]) {
	const o: Record<string, string> = {};
	for (let i = 0; i < args.length; i += 2) o[args[i].replace(/^--/, '')] = args[i + 1];
	return o;
}

if (fs.existsSync('.env')) process.loadEnvFile('.env');
const [cmd, ...rest] = process.argv.slice(2);
const commands: Record<string, () => unknown> = {
	inbox: () => console.log(inbox(rest[0], rest[1])),
	join: () => join(rest[0]),
	mux: () => mux(rest[0], rest[1]),
	login,
	upload: () => upload(flags(rest)),
	'publish-at': () => console.log(nextDayAt(12).toISOString()),
	selftest,
};
if (!commands[cmd]) {
	console.error('usage: youtube.ts inbox <year> <day> | join <dir> | mux <dir> <srt> | login | upload --file --title --description <file> --captions <srt> --playlist <title> [--tags a,b] [--publish-at ISO] | publish-at | selftest');
	process.exit(2);
}
Promise.resolve().then(commands[cmd]).catch(e => { console.error(e.message ?? e); process.exit(1); });

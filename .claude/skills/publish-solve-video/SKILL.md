---
name: publish-solve-video
description: Publishes a day's Advent of Code solve recording to YouTube: joins the OBS parts, captions it, uploads it scheduled for the next day, adds it to the Advent of Code playlist and the README. Use for "upload/publish today's video", "post the day 3 recording", or any AoC solve video to YouTube.
---

Turns the parts in a day's inbox folder into one captioned video, scheduled on YouTube. All API and ffmpeg work is `npx tsx scripts/youtube.ts <command>`, run from the repo root in PowerShell (Git Bash's `/c/...` paths break ffmpeg and Node on this PC).

Inputs: the day (and the year, default the current one). `<DD>` is the day zero-padded.

- **Inbox:** the folder holding the day's OBS parts, `<AOC_RECORDINGS_DIR>\<year>\<DD>\`, where `AOC_RECORDINGS_DIR` is set in the repo's `.env`. Get it with `inbox <year> <day>`. OBS names parts by start time, so name order is recording order.
- **Credentials:** `~\.agents\state\aoc-youtube\` (`client_secret.json`, `token.json`), never in the repo.

## Steps

1. **Preflight.** If `client_secret.json` or `token.json` is missing, do the one-time setup in [SETUP.md](SETUP.md) with the user first. If `inbox` says `AOC_RECORDINGS_DIR` is not set, ask the user where recordings should live and add it to `.env`. If the inbox has no video parts, ask where the recording is.
2. **Join.** Run `join <inbox>`. It refuses parts whose codecs or sizes differ; tell the user, don't work around it. Done when `joined.mkv` exists.
3. **Transcribe.** Use the `transcribe-media` skill on `joined.mkv` with `--format srt --language en`. Pass it a `C:/...`-style path. It prints the SRT's path last; copy that file to `<inbox>\captions.srt`. Read it: an empty or garbage transcript means stop and tell the user.
4. **Embed.** Run `mux <inbox> <inbox>\captions.srt`. It writes `video.mkv` with the captions as a soft English track, and removes `joined.mkv`.
5. **Description.** Write `<inbox>\description.txt`:
   ```
   Puzzle: https://adventofcode.com/<year>/day/<day>
   Code: https://github.com/RascalTwo/AdventOfCode/tree/master/<year>/<DD>

   0:00 <chapter>
   ...
   ```
   Write the chapters from `captions.srt`: one per real phase of the solve (reading the puzzle, part 1, debugging, part 2, cleanup or optimising), named in plain words. YouTube only shows chapters when the first is `0:00`, there are at least three, and each lasts 10 s or more; use `h:mm:ss` past an hour.
6. **Ask the user before uploading.** Uploading puts the video on their channel, even when it's scheduled. Show all of the following and wait for a yes:
   - the parts in join order;
   - the title, `Advent of Code <year> Day #<DD>`;
   - the full description;
   - the tags, `advent of code,aoc,<year>` plus the language of each `solve.*` file in `<year>\<DD>\` that differs from its copy in `template\` (untouched stubs don't count; e.g. `typescript`);
   - the playlist, `Advent of Code` (the channel's existing one, shared by every year);
   - the publish time. The default is 12:00 the next day in this machine's time zone; print it with `publish-at` and show it in local time. They may give another time; pass it to the upload as ISO 8601.
7. **Upload.** Run `upload --file <inbox>\video.mkv --title "<title>" --description <inbox>\description.txt --captions <inbox>\captions.srt --playlist "Advent of Code" --tags <tags>` (add `--publish-at <ISO>` if the user changed the time). It uploads the video as private with `publishAt` set, adds the caption track, and adds the video to the playlist. It prints `videoId` and `url`. If it fails after the video uploaded, the error says which step failed; finish that step by hand, never re-upload.
8. **README.** Add a row to the year's table in `README.md`, in the same form as the 2024 rows:
   `| <DD>  | [![YouTube Video](https://img.youtube.com/vi/<id>/hqdefault.jpg)](https://youtu.be/<id>) |`
   If there's no `## <year>` section, add one above the newest year section, with the same header as 2024 and an entry in the table of contents. Commit only `README.md` with the message `Add <year> Day <DD> Solving Video`. Don't push.
9. **Report** the URL, the publish time in local time, and the commit. Keep every file in the inbox; nothing gets deleted.

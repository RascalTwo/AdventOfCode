# Typecheck with TypeScript 7 and bundler module resolution

Status: Accepted, 2026-12-01

## Context and Problem Statement

The repo pinned TypeScript 5.9 and kept `ts-node` as a dependency. Solutions, `scripts/` and the VS Code debug config all run through `tsx` (esbuild), so TypeScript is only used to typecheck (`npm run typecheck`, i.e. `tsc --noEmit`) and nothing used `ts-node`.

TypeScript 7.0.2 is now the `latest` release on npm. It is the native rewrite: fast, but it ships no `tsserver` and only an `unstable/*` programmatic API, so tools that load TypeScript as a library (`ts-node`, VS Code's "Use Workspace Version") cannot use it. It also removed two options this tsconfig set: `moduleResolution: "node"` (node10) and `downlevelIteration`.

## Decision

Use TypeScript 7 for command-line typechecking, drop `ts-node`, and set `"module": "preserve"` with `"moduleResolution": "bundler"`.

- `preserve` + `bundler` matches how `tsx` actually resolves and runs these files.
- `downlevelIteration` is removed; with `target: es2022` it did nothing.
- VS Code's editor squiggles keep coming from its bundled TypeScript 6, which may differ from `tsc` in rare cases. That mismatch is accepted.

Non-goals: fixing the remaining type errors in old 2022–2024 solutions.

## Alternatives Considered

- Stay on TypeScript 5.9: no work, but the tsconfig keeps options that TypeScript 6 deprecates and 7 removes, so the upgrade only gets harder.
- TypeScript 6.0.3: still loadable by VS Code as a workspace version and by `ts-node`, but nothing here needs either, and it would leave the repo a major version behind `latest`.
- `module`/`moduleResolution` `nodenext`: gave the same error count (34) as `bundler`, but models Node's own loader (CommonJS vs ESM by file and package type) rather than `tsx`, which is what runs the code.

## More Information

Typecheck errors went from 38 to 34 with no new problems (one existing error on `2023/17/solve.ts:178` is now reported as TS2869 instead of TS2881); 2025, 2026, `scripts/` and `template/` are clean. If VS Code ships TypeScript 7 as its built-in language service, or the editor's errors disagree with `tsc`, try the TypeScript Native Preview extension so both use 7.

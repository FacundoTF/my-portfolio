# Feature: project-languages

## Objective

Show every language of each portfolio repository (ordered by bytes of code, largest first) and hide
the selection topic (`portfolio`) from the project chips.

## Problem / Why

`GET /users/{username}/repos` only exposes the primary `language`, so cards show a single language.
The selection topic is an implementation detail and adds no value to visitors.

## Decision

REST `GET /repos/{owner}/{repo}/languages` per selected repository (user choice, 2026-10-07), over
GraphQL: works without a token, small change inside the existing adapter, KV cache absorbs calls.

## Scope / constraints

- Backend hexagonal layering unchanged; adapter fetches languages only for repos that pass the topic
  filter; per-repo languages failure maps to `upstream_error` like the rest of the source
  (stale-on-error still applies).
- Cache entries without `languages` must be treated as a miss (schema change), not a crash.
- Contract: `Project.languages: string[]` (ordered by bytes desc) replaces `primaryLanguage`.
- Topic hidden case-insensitively, using the configured topic.
- TDD: off (no project/session config). Runners: `deno task test` (Deno + Vitest), `deno task e2e`.

## Tasks

| ID | Task                                                                        | Route                                    | Status |
| -- | --------------------------------------------------------------------------- | ---------------------------------------- | ------ |
| L1 | API: languages per repo, topic hidden, cache schema, contract change, tests | delegated (writer: 2+ non-trivial files) | [ ]    |
| L2 | Web: render all languages then topics in `ProjectCard`, tests               | delegated (same writer)                  | [ ]    |

## Progress / Evidence

_None yet._

## Engram mirror

Pending unless Engram accepts writes this session.

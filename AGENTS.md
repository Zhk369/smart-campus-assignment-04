# Smart Campus Room Availability Checker

## Project (purpose, fictional data, current structure)

This repository is a React, TypeScript, and Vite prototype for checking campus room availability and filtering rooms by capacity and required equipment. The room and booking data in `src/lib/sampleData.ts` is fictional; the demo uses a hardcoded current time and does not persist data.

Current structure:
- `src/App.tsx` composes the page and manages selected room, time, filters, and availability feedback.
- `src/components/` contains the room filters and cards, time inputs, result panel, and booking timeline.
- `src/lib/checkAvailability.ts` contains booking validation and overlap checks. `src/lib/filterRooms.ts` filters room fixtures, and `src/lib/time.ts` converts and formats times.
- `src/lib/sampleData.ts` contains room and booking fixtures; `src/types.ts` defines the shared data types.
- `src/App.test.tsx` tests availability rules, room filtering, and room-filter UI integration.

## Constraints (preserve AC1–AC6; no backend, login, database, or saved booking creation)

Preserve all acceptance criteria:
- **AC1:** Reject invalid, reversed, out-of-day, and past-time intervals; allow a valid interval ending at midnight.
- **AC2:** Allow durations up to and including 120 minutes; reject longer bookings.
- **AC3:** A blocked room is unavailable.
- **AC4:** Reject overlapping bookings while allowing intervals whose endpoints only touch.
- **AC5:** Availability checks must not mutate room or booking fixtures.
- **AC6:** Preserve the existing responsive desktop/mobile interface and clear availability, conflict, and validation feedback.

Keep this as a frontend prototype. Do not add a backend, login, database, or saved booking creation.
Keep all room, booking, location, and owner data fictional. Do not add real personal
information or personally identifiable information (PII). Do not add secrets, API keys,
credentials, or environment values; do not commit them to source or test fixtures.
Do not configure or initiate external deployments or external hosting integrations.

## Safe and prohibited commands

Safe for routine inspection and verification: `git diff`, `git status`, `git log`,
`npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run dev`
when started and stopped as a local development process.

Prohibited without a separately approved, task-specific instruction: destructive Git
operations (such as reset or force checkout), dependency upgrades or removals,
deployment commands, secret handling, external network publication, and edits outside
the explicitly approved scope.

Human approval is mandatory before applying patches, merging changes, creating commits,
or accepting an implementation. Report the proposed diff and verification status first;
do not present unrun checks as passed.

## Engineering rules (prefer pure functions and minimal changes; use at most 2 justified patterns; do not mutate booking fixtures; keep responsive desktop/mobile UI feedback)

- Prefer pure functions for domain rules and make the smallest change that fully addresses the task.
- Do not mutate room or booking fixtures, including while checking availability.
- Preserve the existing component structure, user interactions, and responsive layout unless a requested change requires otherwise.
- Use zero patterns by default. Introduce no more than two design patterns, and only when the current code has a concrete need for them; avoid unnecessary abstractions.
- Keep behavior covered by focused tests in the existing test suite where practical.

## Verification (exact test, typecheck, lint, and dev commands found in `package.json`; require reporting changed files, rationale, and real test output)

Run the repository scripts with:

```bash
npm test
npm run typecheck
npm run lint
npm run dev
```

When reporting work, list the changed files and explain the rationale for each change. Include actual test command output; do not claim tests passed without running them.

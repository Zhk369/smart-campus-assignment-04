# Practice 09 Report

## Changed files

- `src/lib/checkAvailability.ts` — centralized the half-open overlap calculation in a pure helper reused by the availability checker and `isBlocked`.
- `src/App.test.tsx` — added an explicit regression test for a request starting before the current time; all prior assertions were retained.
- `PRACTICE_09_REPORT.md` — recorded the refactoring, verification output, behavior comparison, and reflection.

`AGENTS.md` was read before making changes and was not modified.

## Pattern rationale

The overlap condition was written separately in `checkAvailability` and `isBlocked`, so a future rule change could make the displayed blocked status disagree with the booking verdict. I chose no named design pattern; the smallest suitable refactoring is a pure `findOverlappingBookings` helper in the existing availability module. Both callers now use the same half-open interval predicate, which preserves the existing overlap list and touching-endpoint behavior while avoiding duplicated rule logic. This is a narrow module-level reuse decision, not an Adapter or Strategy: the app has no alternate booking providers or interchangeable policies that would justify either pattern. The expected benefit is one authoritative overlap rule that is easier to review and regression-test, with no change to fixtures, UI composition, or booking persistence.

## Verification

Test command:

```text
$ npm test
> vite-react-typescript-starter@0.0.0 test
> vitest run

 RUN  v3.2.7 /home/zhanibekabdullayev/Documents/SE/SmartCampus/Bolt-main

 ✓ src/App.test.tsx (19 tests) 253ms

 Test Files  1 passed (1)
      Tests  19 passed (19)
   Start at  19:46:45
   Duration  1.64s (transform 124ms, setup 0ms, collect 330ms, tests 253ms, environment 450ms, prepare 283ms)
```

Result: 19 passed, 0 failed.

Typecheck command:

```text
$ npm run typecheck
> vite-react-typescript-starter@0.0.0 typecheck
> tsc --noEmit -p tsconfig.app.json
```

Result: passed (exit code 0; no diagnostics).

## Before/after behavior comparison

- **AC1 — past, reversed, and invalid times:** Before, requests starting at or before `currentTime` and reversed/out-of-day intervals were rejected. After, the same rules remain; tests now explicitly include a strictly past request in addition to the existing current-time and reversed-interval cases. Valid intervals ending at midnight remain accepted.
- **AC2 — duration:** The 120-minute limit is unchanged; 121 minutes remains rejected.
- **AC3 — blocked room:** Blocked rooms remain unavailable.
- **AC4 — overlaps and touching endpoints:** Actual overlaps remain rejected and returned; adjacent intervals remain allowed. Both overlap callers now share the same predicate.
- **AC5 — immutable fixtures:** The checker still reads bookings without mutating the input array or its booking objects; the existing immutability assertion remains.
- **AC6 — responsive UI and feedback:** No UI files or layout/feedback behavior changed; the existing mobile/desktop layout, time controls, result feedback, and timeline remain as before.

## Reflection

Reading `AGENTS.md` first made the intended boundaries and required verification explicit: this is a fictional-data frontend prototype, AC1–AC6 and the responsive UI must remain intact, and no backend or persistence should be introduced. An unguided recommendation might have expanded the work into a new abstraction or broader UI changes. The guide favored a small shared pure helper and a focused regression test instead, and helped keep the work aligned with the repository’s actual test and typecheck commands.

# Practice 10 Report

## 1. Baseline & Verification Evidence

### Located files and setup

- [`README.md`](README.md): documents the React/Vite prototype, prerequisites, development command, and test command.
- [`AGENTS.md`](AGENTS.md): documents project structure, acceptance criteria AC1-AC6, frontend constraints, engineering rules, verification commands, security boundaries, safe/prohibited commands, and mandatory human approval.
- [`package.json`](package.json): provides `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run dev`.
- [`src/App.test.tsx`](src/App.test.tsx): contains availability, filtering, mutation, and UI integration tests.
- `vite.config.ts`: configures Vitest for the jsdom environment and `src/**/*.test.{ts,tsx}` discovery.
- `eslint.config.js`: defines ESLint, TypeScript, React Hooks, and React Refresh checks.
- No `.github`, `.husky`, or other tracked CI/hook configuration was found.

### Before/after command evidence

| Check | Before mitigation | After mitigation |
|---|---|---|
| `npm test` | No baseline test result was recorded before the mitigation work. The audit did not run the test suite. | `20` tests passed, `0` failed, in `1` test file. |
| `npm run typecheck` | No baseline result was recorded before mitigation work. | Passed with exit code `0`; `tsc --noEmit -p tsconfig.app.json` produced no diagnostics. |
| `npm run build` | No baseline result was recorded before mitigation work. | Passed with exit code `0`; Vite transformed `1573` modules and produced `dist` assets. |
| `npm run lint` | No baseline result was recorded before mitigation work. | Passed with exit code `0`; `eslint .` produced no diagnostics. |
| `npm audit --json` | Production-only audit previously reported `0` production vulnerabilities. | Full audit found `10` vulnerabilities: `8` moderate and `2` critical. It exited with code `1`. |

The final verification evidence was collected with real terminal runs:

```text
npm test
1 passed test file
20 passed tests
0 failed tests
```

```text
npm run typecheck
Exit code: 0
No TypeScript diagnostics emitted.
```

```text
npm run build
vite v7.3.8
1573 modules transformed
dist/index.html: 0.71 kB
dist/assets/index-DbmhckK-.css: 17.58 kB
dist/assets/index-DbmhckK-.js: 160.62 kB
Built successfully
```

```text
npm run lint
Exit code: 0
eslint . produced no diagnostics.
```

No browser-level visual test, mobile viewport test, CI run, or deployment smoke test was run.

## 2. Challenged AI Findings & Risk Register (Markdown Table)

Likelihood and impact use a `1-3` scale. Initial score is `Likelihood × Impact`.

| ID | Category | Status | Cause/Event/Consequence | Affected Component | Evidence | Likelihood | Impact | Initial Score | Proposed Mitigation | Owner | Verification Method |
|---|---|---|---|---|---|---:|---:|---:|---|---|---|
| **TOP-1** | Correctness / Maintainability | confirmed | `checkAvailability` contained a hardcoded `(09:00)` past-time message even when `currentTime` changed. A non-09:00 current time could produce misleading validation feedback and maintenance drift. | [`src/lib/checkAvailability.ts`](src/lib/checkAvailability.ts) | `checkAvailability` received `currentTime`; the original reason string did not use it. | 3 | 2 | **6** | Dynamically format `currentTime` with `minutesToLabel` and add a non-09:00 test. | Developer / agent | Direct unit test at `08:15`; run `npm test`. Mitigation applied. |
| **TOP-2** | Security / Agent Operations | confirmed | Agent rules did not explicitly prohibit real PII, secrets, external deployment, or ensure human approval before patching/merging. An agent could expand scope or publish data unintentionally. | [`AGENTS.md`](AGENTS.md) | Original file contained frontend and AC constraints but no explicit PII/secrets/deployment/approval boundary. | 2 | 3 | **6** | Add explicit security boundaries, a safe/prohibited command section, and a mandatory human-approval gate. | Maintainer | Review `AGENTS.md`; verify every patch/deployment/merge remains human-approved. Mitigation applied. |
| R3 | Supply-chain Security | confirmed | Full dependency audit reports vulnerable Vitest, `tinypool`, and TypeScript ESLint dependency trees. Affected development/test tooling may expose file-read, code-injection, prototype-pollution, or RCE risk in an exposed runner. | `package.json`, `package-lock.json`, Vitest toolchain | `npm audit --json`: `10` total, `8` moderate, `2` critical. Fix hints identify Vitest `5.1.1` and TypeScript ESLint remediation. | 2 | 3 | **6** | Upgrade affected dependencies with human-approved compatibility testing; rerun audit and test/typecheck/build/lint. | Maintainer | `npm audit --omit=dev` and full `npm audit`; test Vitest compatibility and inspect lockfile diff. |
| R4 | Correctness | plausible-unverified | Native time inputs and `labelToMinutes` may represent midnight inconsistently. AC1 expects a valid interval ending at `24:00`, but `labelToMinutes` rejects hours above `23`. A browser might reject or normalize `24:00`, causing the UI to disagree with the unit-level rule. | [`src/lib/time.ts`](src/lib/time.ts), [`src/components/TimeInput.tsx`](src/components/TimeInput.tsx), [`src/App.tsx`](src/App.tsx) | Domain tests cover `1440`; UI code uses `<input type="time">` and `labelToMinutes`. No browser test was run. | 2 | 2 | **4** | Add browser/DOM tests for midnight entry and explicitly document or normalize midnight behavior. | Developer / agent | Test representative Chromium/Firefox behavior and add UI integration coverage for `23:00-24:00`. |
| R5 | Correctness / Data Integrity | plausible-unverified | `b220` contains a fixture booking with `start === end` in `src/lib/sampleData.ts`. Zero-duration fixture data should be rejected by a validity invariant, but the overlap formula only considers interval intersection and may fail to expose bad fixture state. | [`src/lib/sampleData.ts`](src/lib/sampleData.ts), [`src/lib/checkAvailability.ts`](src/lib/checkAvailability.ts) | Static evidence shows the `13:00-13:00` booking. No fixture-invariant test was run. | 2 | 2 | **4** | Add a fixture validation test requiring `0 <= start < end <= 1440`, or correct the fixture if it is accidental. | Developer / agent | Unit-test every booking fixture and verify fixture mutations remain prohibited. |
| R6 | Reliability / Agent Operations | confirmed | There is no CI workflow or automated hook to run tests, typecheck, lint, build, or audit every change. A commit or pull request can reach review with unverified behavior. | `.github/workflows`, `.husky`, package scripts | No tracked `.github`, `.husky`, or hook file was found; package scripts exist but are not automatically enforced. | 3 | 2 | **6** | Add a minimal CI workflow and, optionally, non-destructive local hooks; require checks before merge. | Maintainer | Inspect workflow/hook execution, verify pull-request status checks, and test a deliberately failing change in CI. |

## 3. Agent-Readiness Audit

### Assigned level: Level 2 — Documented

The repository has a baseline executable setup and documented agent instructions, including structure, AC1-AC6, frontend constraints, engineering rules, and verification commands. It therefore exceeds a bare baseline, but it does not meet the automated and enforced controls required for Level 3.

### `AGENTS.md` review summary

- The current file explicitly preserves AC1-AC6.
- It prohibits backend, login, database, saved booking creation, fixture mutation, and unrelated patterns.
- It now explicitly requires fictional PII data, no secrets, no external deployments, safe command boundaries, and human approval.
- It requires reporting changed files and actual verification output.
- It does not yet require CI status, dependency audits, `git diff` evidence, or merge/release approval in an enforceable form.

### Concrete missing gaps

- No tracked CI workflow under `.github/workflows`.
- No pre-commit/pre-push hook under `.husky` or an equivalent.
- No enforced pull-request status gate for test, typecheck, lint, and build.
- Full `npm audit` reports `10` vulnerabilities, including `2` critical.
- No automated production dependency audit in CI.
- No secret/PII scanning configuration.
- No branch protection or merge approval evidence.
- No browser-level E2E or responsive viewport evidence.
- No fixture-invariant test and no midnight UI regression test.
- No recorded baseline or historical command evidence was stored before mitigation work.

## 4. Evidence of Two Mitigations

### Mitigation 1: dynamic past-time error

Exact code change in [`src/lib/checkAvailability.ts`](src/lib/checkAvailability.ts):

```diff
   if (start <= currentTime) {
-    reasons.push('Start time must be after the current time (09:00).');
+    reasons.push(
+      `Start time must be after the current time (${minutesToLabel(currentTime)}).`,
+    );
   }
```

Targeted regression test added to [`src/App.test.tsx`](src/App.test.tsx):

```diff
+  it('AC1: reports the actual non-09:00 current time in the past-time error', () => {
+    const result = checkAvailability({
+      start: 480,
+      end: 540,
+      room: makeRoom(),
+      currentTime: 8 * 60 + 15,
+    });
+
+    expect(result.verdict).toBe('unavailable');
+    expect(result.reasons).toContain(
+      'Start time must be after the current time (08:15).',
+    );
+  });
```

Test evidence:

- Before mitigation: no baseline test output was recorded. The original hardcoded message was confirmed by static inspection, but the suite was not run before editing.
- After mitigation: `npm test` passed `20/20` tests in `1/1` test file.

Residual score for TOP-1:

- Revised likelihood: `1` (dynamic formatting now directly exercised).
- Revised impact: `2`.
- Residual risk: `1 × 2 = 2`.

### Mitigation 2: agent governance boundaries

[`AGENTS.md`](AGENTS.md) now includes:

- Fictional room, booking, location, and owner data only.
- No real PII or personally identifiable information.
- No secrets, API keys, credentials, or committed environment values.
- No external deployments or external hosting integrations.
- Explicit safe commands: read-only Git inspection and local verification/build/dev commands.
- Explicit prohibited commands and scope actions without task-specific approval.
- Mandatory human approval before applying patches, merging, committing, or accepting.

Residual score for TOP-2:

- Revised likelihood: `1` (a written gate exists, although not automated).
- Revised impact: `3`.
- Residual risk: `1 × 3 = 3`.

Governance controls remain dependent on agent/human compliance; CI and branch protection are still absent.

## 5. Background Coding Agent Thought Experiment

A background coding agent should work on a separate named branch or isolated worktree, never directly on the maintainer’s active branch.

### Isolation

- Create a dedicated branch/worktree for the task.
- Keep unrelated local changes untouched.
- Do not modify files outside the approved scope.
- Preserve AC1-AC6 and existing responsive UI behavior.
- Do not mutate room or booking fixtures.
- Keep the change set focused and reviewable.

### Permitted files

Permitted files should be enumerated in the task brief. By default, the agent may read the repository and edit only the approved implementation/test/documentation files named by the task. It must not infer permission to change dependencies, CI, deployment configuration, package manifests, or unrelated components.

### Allowed commands

- Read-only commands: `git status`, `git diff`, `git log`, and targeted file reads.
- Verification: `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
- Local development: `npm run dev`, only for a bounded local session.
- A dependency audit may be run only for inspection unless a dependency change is separately approved.

### Prohibited commands

- `git reset --hard`, force checkout, force push, destructive cleanup, or unrelated history rewriting.
- Dependency upgrades/removals and lockfile changes without separate approval.
- Deployment, external hosting, external publication, secret handling, or network publication.
- Running commands not needed for the approved task or editing files outside the approved scope.
- Changing tests merely to make a failing implementation pass.
- Creating commits or merging unless a specific human approval covers those actions.

### Required evidence package

Before reporting completion, the agent must provide:

1. A concise summary and exact changed-file list.
2. A complete `git diff`.
3. Actual `npm test` output.
4. Actual `npm run typecheck` output.
5. Actual `npm run lint` output.
6. Actual `npm run build` output.
7. Any `npm audit` output if dependency scope is implicated.
8. A review note listing assumptions, uncertainty, and residual risks.
9. Confirmation that no secrets, real PII, external deployment, or unrelated files were introduced.
10. A statement that all actions remain unmerged and undeployed until explicit human approval.

The human reviewer must inspect the diff and evidence, approve or reject the work, and independently decide whether to merge or deploy.

## 6. Release Decision (GO / CONDITIONAL / NO-GO)

**Recommendation: CONDITIONAL**

The implementation and scoped mitigations have supporting local evidence:

- `npm test`: `20/20` passed.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- The dynamic past-time message now uses the actual `currentTime`.
- A targeted `08:15` test covers a non-09:00 clock.
- `AGENTS.md` now contains explicit PII, secret, deployment, command, and approval boundaries.

The decision is not GO because remaining limitations are material:

- Full `npm audit` reports `10` vulnerabilities: `8` moderate and `2` critical.
- No CI workflow or automated hooks were found.
- No browser/mobile or midnight-UI verification was run.
- The fixture at `13:00-13:00` remains an unverified data-integrity risk.
- No baseline test/typecheck/lint/build output was recorded before the mitigations.
- A dependency upgrade or fixture correction must remain out of scope until separately approved and retested.

CONDITIONAL is appropriate for a local prototype release or merge review only after a human confirms that the remaining supply-chain, CI, browser, and fixture limitations are accepted or tracked. A production-like deployment or release should remain NO-GO until CI enforcement and critical dependency findings are addressed.

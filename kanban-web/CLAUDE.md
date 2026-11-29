End-to-end tests use e2e; read .claude/skills/e2e/SKILL.md before writing or running one.

Every e2e test must use pace so a person can follow its video: `import { pace } from './support/pace'`, register the test with `{ video: 'on' }`, and `await pace()` after each step (run with `PACE_MS=1500`). Tests in `tests/` match the pattern of `tests/counters.e2e.ts`.

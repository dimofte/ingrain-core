# Consistency Analysis: Onboarding & Design Fixes

**Date**: 2026-01-04
**Artifacts Analyzed**: spec.md, plan.md, tasks.md, data-model.md, contracts/api.md
**Constitution Version**: 1.1.2

---

## Executive Summary

**Overall Status**: ✅ PASS (Minor Issues)

The specification artifacts are well-aligned with 100% requirements coverage. Two minor issues identified that should be addressed before implementation.

| Metric | Value |
|--------|-------|
| Functional Requirements | 13 |
| User Stories | 4 |
| Total Tasks | 48 |
| Requirements Coverage | 100% |
| Constitution Violations | 0 |
| Issues Found | 2 (Minor) |

---

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|
| F-001 | Parallelization | Minor | tasks.md:L81,L82 | T014/T015 marked [P] parallel but both modify DashboardHero.tsx | Remove [P] from T015 - should be sequential after T014 |
| F-002 | Missing Detail | Minor | spec.md vs tasks.md | FR-005 (locked teaser variant) has single task T018 but design complexity unclear | Verify design.html for teaser layout; may need subtasks |

---

## Requirements Coverage

All 13 functional requirements have corresponding task coverage.

| Requirement | Description | Covered By | Status |
|-------------|-------------|------------|--------|
| FR-001 | Auto-redirect after OAuth registration | T008, T009 | ✅ |
| FR-002 | Distinguish first-time vs returning users | T012, T013 | ✅ |
| FR-003 | Welcome variant dashboard display | T014, T015, T019 | ✅ |
| FR-004 | Practice empty state for new users | T017 | ✅ |
| FR-005 | Locked/teaser practice item | T018 | ✅ |
| FR-006 | Remove tab-based navigation | T024 | ✅ |
| FR-007 | Settings via footer link | T021, T022, T023, T027, T028 | ✅ |
| FR-008 | Redirect /profile to /settings | T025, T026 | ✅ |
| FR-009 | Track active days (lesson OR practice) | T004, T005, T006, T030 | ✅ |
| FR-010 | Count each calendar day once | T004 (PK constraint), T032 | ✅ |
| FR-011 | Display "Day X" in footer | T035 | ✅ |
| FR-012 | Use device local timezone | T032 | ✅ |
| FR-013 | Offline-first with server sync | T031, T037 | ✅ |

---

## User Story → Phase Mapping

| User Story | Priority | Phase | Tasks | Status |
|------------|----------|-------|-------|--------|
| US1: Post-Registration | P1 | Phase 3 | T008-T011 | ✅ Consistent |
| US2: Welcome Dashboard | P1 | Phase 4 | T012-T020 | ✅ Consistent |
| US3: Navigation Restructure | P2 | Phase 5 | T021-T029 | ✅ Consistent |
| US4: Active Days | P2 | Phase 6 | T030-T037 | ✅ Consistent |

---

## Constitution Alignment

| Principle | Requirement | Implementation | Status |
|-----------|-------------|----------------|--------|
| 0. Update existing code | Modify existing components | DashboardHero, PracticeCard, callback.ts modifications | ✅ PASS |
| I. E2E Testing First | E2E tests for user flows | T038-T042 create Playwright tests | ✅ PASS |
| II. Query Key Factory | Use queryKeys factory | T001, T002 add keys to lib/queryKeys.ts | ✅ PASS |
| III. Offline-First | Offline read, queue writes | T031, T037 implement local cache + sync | ✅ PASS |
| IV. Component Boundaries | Respect placement rules | Components in domain/dashboard/, hooks in hooks/ | ✅ PASS |
| V. Consistent Loading | Standard loading components | T036 uses Spinner for loading state | ✅ PASS |
| VI. Git Branching | No auto-branch creation | Using existing fix-registration branch | ✅ PASS |

---

## Data Model Consistency

| Entity | Spec Definition | Data Model | API Contract | Status |
|--------|-----------------|------------|--------------|--------|
| User Active Day | user ref, calendar date, activity type, timestamp | user_active_days table with matching columns | Upsert with ON CONFLICT | ✅ Consistent |
| User Stats | total active days, last active, first active | Derived via COUNT query | count query in api.md | ✅ Consistent |

**Database Trigger Chain**:
- Lesson completion → user_lesson_progress.is_completed → trigger → user_active_days INSERT
- Practice completion → mark_practice_completed function → user_active_days INSERT

Both paths documented in data-model.md and tasks.md (T005, T006).

---

## Dependency Analysis

### Critical Path
```
Phase 1 (Setup) → Phase 2 (Database) → Phase 6 (US4: Active Days)
                ↘ Phase 3 (US1) ──────────────────────────────────→ Phase 7 (E2E)
                ↘ Phase 4 (US2) ──────────────────────────────────→ Phase 7 (E2E)
                ↘ Phase 5 (US3) ──────────────────────────────────→ Phase 7 (E2E)
```

**Blocking Dependencies**:
- Phase 2 MUST complete before Phase 6 (database required for active days)
- All user stories must complete before Phase 7 (E2E tests)

**Parallel Opportunities** (verified safe):
- Phase 3, 4, 5 can run in parallel after Phase 1
- T038, T039, T040, T041 (E2E tests) can run in parallel

---

## Gap Analysis

### Covered
- ✅ Auth callback modification points identified (lines 162-166)
- ✅ Tab removal strategy defined (hide vs restructure)
- ✅ First-time detection query specified (count completed lessons)
- ✅ Active days storage schema complete with RLS policies
- ✅ Offline sync strategy documented (local cache + server sync)

### Potential Gaps (Low Risk)
- ⚠️ No explicit task for removing onboarding-related i18n keys (T011 mentions "if present")
- ⚠️ Cross-platform testing (T046, T047) marked manual - consider automation

---

## Recommendations

### Before Implementation
1. **Fix F-001**: Update tasks.md line 82 to remove [P] marker from T015
2. **Verify F-002**: Check docs/design/design.html for teaser layout complexity

### During Implementation
3. Start with Phase 1 + Phase 2 to unblock all user stories
4. Prioritize US1 (P1) as it fixes a critical bug
5. Use parallel task opportunities where marked safe

### After Implementation
6. Run full E2E suite before merge
7. Manual cross-platform verification (iOS + Android + Web)

---

## Metrics Summary

```
┌─────────────────────────────────────────┐
│ ANALYSIS METRICS                        │
├─────────────────────────────────────────┤
│ Total Requirements:        13           │
│ Total Tasks:               48           │
│ Coverage:                  100%         │
│ Constitution Violations:   0            │
│ Critical Issues:           0            │
│ Minor Issues:              2            │
│ Ready for Implementation:  ✅ YES       │
└─────────────────────────────────────────┘
```

---

## Next Actions

1. ☐ Apply fix for F-001 (remove [P] from T015 in tasks.md)
2. ☐ Review design.html for teaser component (F-002)
3. ☐ Begin implementation with Phase 1 (Setup)

---

*Analysis generated by speckit.analyze*

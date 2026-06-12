# API Contracts: Onboarding & Design Fixes

**Date**: 2026-01-04
**Feature**: 003-onboarding-design-fixes

---

## Overview

This feature primarily uses Supabase direct queries (via PostgREST) rather than custom Edge Functions. Below are the query contracts.

---

## Query: Get Active Days Count

Retrieves the total number of active days for a user.

**Table**: `user_active_days`

**Query**:
```typescript
const { count, error } = await supabase
  .from('user_active_days')
  .select('*', { count: 'exact', head: true })
  .eq('user_id', userId);
```

**Response**:
- `count`: number - Total active days
- `error`: PostgrestError | null

**TanStack Query Key**:
```typescript
queryKeys.progress.activeDays(userId)
// Returns: ['progress', 'activeDays', userId]
```

---

## Query: Check First-Time User Status

Determines if user has completed any lessons.

**Table**: `user_lesson_progress`

**Query**:
```typescript
const { count, error } = await supabase
  .from('user_lesson_progress')
  .select('*', { count: 'exact', head: true })
  .eq('user_id', userId)
  .eq('is_completed', true);
```

**Response**:
- `count`: number - 0 = first-time user, > 0 = returning user
- `error`: PostgrestError | null

**Derivation**:
```typescript
const isFirstTimeUser = count === 0;
```

---

## Mutation: Record Active Day

Inserts an active day record. Idempotent (ignores duplicates).

**Table**: `user_active_days`

**Mutation**:
```typescript
const { error } = await supabase
  .from('user_active_days')
  .upsert({
    user_id: userId,
    active_date: localDate, // YYYY-MM-DD format
    activity_type: 'lesson' | 'practice'
  }, {
    onConflict: 'user_id,active_date',
    ignoreDuplicates: true
  });
```

**Notes**:
- This is typically handled by database triggers automatically
- Manual insertion needed only for offline sync scenarios

---

## Extended Dashboard Data

The existing dashboard hook needs extension to include:
1. First-time user status
2. Active days count

**Current Response** (from `useDashboard`):
```typescript
interface DashboardData {
  currentLesson: Lesson | null;
  currentPractice: PracticeItem | null;
  stats: DashboardStats;
}

interface DashboardStats {
  streakDays: number;
  completionPercentage: number;
}
```

**Extended Response**:
```typescript
interface DashboardData {
  currentLesson: Lesson | null;
  currentPractice: PracticeItem | null;
  stats: DashboardStats;
  isFirstTimeUser: boolean;  // NEW
  activeDays: number;        // NEW
}

interface DashboardStats {
  streakDays: number;
  completionPercentage: number;
}
```

---

## Route Contracts

### Redirect: /profile → /settings

**Implementation**: Expo Router redirect

```typescript
// In app/_layout.tsx or dedicated redirect file
export const unstable_settings = {
  initialRouteName: 'index',
};

// Or use Redirect component
import { Redirect } from 'expo-router';

export default function ProfileRedirect() {
  return <Redirect href="/settings" />;
}
```

### Navigation: Dashboard → Settings

**Trigger**: Footer settings link press

**Action**:
```typescript
router.push('/settings');
```

---

## TypeScript Types

### New Types

```typescript
// types/dashboard.ts (extend existing)

export interface ActiveDaysData {
  count: number;
  lastActiveDate: string | null;
}

// types/user.ts (if new file needed)

export interface UserActiveDay {
  userId: string;
  activeDate: string;  // YYYY-MM-DD
  activityType: 'lesson' | 'practice';
  firstActivityAt: string;  // ISO timestamp
}
```

### Query Keys Extension

```typescript
// lib/queryKeys.ts

export const queryKeys = {
  // ... existing keys
  progress: {
    // ... existing progress keys
    activeDays: (userId: string | undefined) =>
      ['progress', 'activeDays', userId] as const,
    isFirstTime: (userId: string | undefined) =>
      ['progress', 'isFirstTime', userId] as const,
  },
};
```

---

## Error Handling

| Error Code | Meaning | User-Facing Message |
|------------|---------|---------------------|
| PGRST116 | No rows returned | (Not an error for counts) |
| 42501 | RLS violation | "Unable to load progress" |
| 23503 | Foreign key violation | "User session expired" |

**Recovery Strategy**:
- For network errors: Use cached/local data
- For RLS violations: Prompt re-authentication
- For unknown errors: Show generic error, log to monitoring

# Data Model: Onboarding & Design Fixes

**Date**: 2026-01-04
**Feature**: 003-onboarding-design-fixes

---

## New Entities

### user_active_days

Tracks individual calendar days where user performed qualifying activity.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| user_id | UUID | PK, FK → users(id) ON DELETE CASCADE | User reference |
| active_date | DATE | PK, NOT NULL | Calendar date (in user's local timezone) |
| activity_type | TEXT | NOT NULL, CHECK IN ('lesson', 'practice') | What triggered the active day |
| first_activity_at | TIMESTAMPTZ | DEFAULT NOW() | Timestamp of first qualifying activity |

**Indexes**:
- Primary key on `(user_id, active_date)` - ensures one record per user per day
- Index on `user_id` for efficient count queries

**RLS Policies**:
- SELECT: `auth.uid() = user_id`
- INSERT: `auth.uid() = user_id`
- UPDATE: None (immutable once created)
- DELETE: None (preserve history)

---

## Existing Entities (No Schema Changes)

### users
No changes. `onboarding_completed` field exists but won't be used for first-time detection (using lesson progress instead).

### user_lesson_progress
Used for first-time user detection:
- Query: `SELECT COUNT(*) FROM user_lesson_progress WHERE user_id = ? AND is_completed = true`
- If count = 0 → first-time user

### user_streaks
Continues to track consecutive streak days. Active days is a separate concept (cumulative, not consecutive).

---

## Local Storage Schema (AsyncStorage)

### Active Days Cache

**Key**: `@eql/active-days-cache`

**Value Schema**:
```typescript
interface ActiveDaysCacheEntry {
  date: string;        // ISO date string (YYYY-MM-DD)
  activityType: 'lesson' | 'practice';
  synced: boolean;     // Whether synced to server
}

type ActiveDaysCache = ActiveDaysCacheEntry[];
```

**Behavior**:
- On activity completion: Add entry if date not present, mark `synced: false`
- On network available: Sync entries where `synced === false`, mark `synced: true`
- On app launch: Fetch server count, reconcile with local cache
- Cache eviction: Remove entries older than 365 days (optional optimization)

---

## Query Patterns

### Get Active Days Count
```sql
SELECT COUNT(*) as active_days_count
FROM user_active_days
WHERE user_id = :user_id;
```

### Record Active Day (Idempotent)
```sql
INSERT INTO user_active_days (user_id, active_date, activity_type)
VALUES (:user_id, :local_date, :activity_type)
ON CONFLICT (user_id, active_date) DO NOTHING;
```

### Check If First-Time User
```sql
SELECT COUNT(*) as completed_lessons
FROM user_lesson_progress
WHERE user_id = :user_id AND is_completed = true;
-- First-time if count = 0
```

---

## Database Migration

**File**: `supabase/migrations/YYYYMMDDHHMMSS_add_user_active_days.sql`

```sql
-- User Active Days Table
CREATE TABLE public.user_active_days (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    active_date DATE NOT NULL,
    activity_type TEXT NOT NULL CHECK (activity_type IN ('lesson', 'practice')),
    first_activity_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, active_date)
);

ALTER TABLE public.user_active_days ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_user_active_days_user ON public.user_active_days(user_id);

-- RLS Policies
CREATE POLICY "Users view own active days"
    ON public.user_active_days FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users insert own active days"
    ON public.user_active_days FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Trigger to record active day on lesson completion
CREATE OR REPLACE FUNCTION public.record_active_day_on_lesson()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.is_completed = TRUE) OR
     (TG_OP = 'UPDATE' AND OLD.is_completed = FALSE AND NEW.is_completed = TRUE) THEN

    INSERT INTO public.user_active_days (user_id, active_date, activity_type)
    VALUES (NEW.user_id, CURRENT_DATE, 'lesson')
    ON CONFLICT (user_id, active_date) DO NOTHING;

  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_record_active_day_lesson
  AFTER INSERT OR UPDATE ON public.user_lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.record_active_day_on_lesson();

-- Note: Practice completion trigger already exists (mark_practice_completed function)
-- Modify it to also record active day, or add separate trigger on user_practice updates
```

---

## Entity Relationships

```
users (1) ─────< user_active_days (many)
   │
   └───────────< user_lesson_progress (many)
                      │
                      └──> lessons (1)
```

---

## Validation Rules

1. **active_date**: Must be valid calendar date, cannot be in the future
2. **activity_type**: Must be 'lesson' or 'practice'
3. **Uniqueness**: Only one record per user per date (enforced by PK)
4. **Immutability**: Once created, active_date entries should not be modified or deleted

---

## Data Flow

### Lesson Completion → Active Day
1. User completes lesson
2. `user_lesson_progress.is_completed` set to true
3. Trigger fires `record_active_day_on_lesson`
4. Active day inserted (or no-op if already exists for today)
5. Client refetches active days count

### Practice Completion → Active Day
1. User marks practice as done
2. Call `mark_practice_completed` function
3. Function also inserts into `user_active_days`
4. Client refetches active days count

### Offline → Online Sync
1. Activity completed while offline → stored in AsyncStorage
2. Network becomes available
3. Sync service reads unsynced entries
4. Batch INSERT with ON CONFLICT DO NOTHING
5. Mark local entries as synced

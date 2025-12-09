```mermaid
erDiagram
    %% USER CORE
    users {
        uuid id PK
        text email
        text display_name
        text timezone
        boolean onboarding_completed
        timestamp created_at
    }

    user_streaks {
        uuid user_id PK, FK
        int current_streak
        int longest_streak
        date last_activity_date
    }

    user_activities {
        uuid id PK
        uuid user_id FK
        text activity_type
        uuid reference_id
        jsonb metadata
    }

    %% CONTENT HIERARCHY
    courses {
        uuid id PK
        text name
        boolean is_published
    }

    sections {
        uuid id PK
        uuid course_id FK
        text name
        int section_order
    }

    lessons {
        uuid id PK
        uuid section_id FK
        text name
        text lesson_type
    }

    screens {
        uuid id PK
        uuid lesson_id FK
        int screen_order
        text screen_type
        jsonb content
    }

    %% LEARNING PROGRESS
    user_lesson_progress {
        uuid user_id PK, FK
        uuid lesson_id PK, FK
        boolean is_completed
        timestamp completed_at
    }

    user_exercise_attempts {
        uuid id PK
        uuid user_id FK
        uuid screen_id FK
        boolean is_correct
        jsonb selected_answer
    }

    %% HOMEWORK ENGINE
    homework_options {
        uuid id PK
        text title
        text guidance
        boolean is_published
    }

    lesson_homework {
        uuid lesson_id PK, FK
        uuid homework_id PK, FK
        int ideal_executions
    }

    user_homework {
        uuid user_id PK, FK
        uuid homework_id PK, FK
        int pending_ideal
        int total_practices
        int session_practices
        date today_date
        boolean is_active
    }

    %% RELATIONSHIPS

    %% User 1:1 Relationships
    users ||--|| user_streaks : "tracks streak"

    %% User 1:N Relationships
    users ||--o{ user_activities : "logs"
    users ||--o{ user_lesson_progress : "completes"
    users ||--o{ user_exercise_attempts : "answers"
    users ||--o{ user_homework : "practices"

    %% Content Hierarchy
    courses ||--|{ sections : "contains"
    sections ||--|{ lessons : "contains"
    lessons ||--|{ screens : "contains"

    %% Content Connections
    lessons ||--o{ user_lesson_progress : "tracked via"
    screens ||--o{ user_exercise_attempts : "attempted via"
    
    %% Homework Connections
    lessons ||--|{ lesson_homework : "recommends"
    homework_options ||--|{ lesson_homework : "linked to"
    homework_options ||--o{ user_homework : "instantiated for"
```
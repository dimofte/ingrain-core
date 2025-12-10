import { Tables } from './database';

// Practice-related types
export type PracticeOption = Tables<'practice_options'>;
export type UserPractice = Tables<'user_practice'>;
export type LessonPractice = Tables<'lesson_practice'>;

export interface PracticeWithUserProgress extends PracticeOption {
    userProgress?: UserPractice;
}

// Practice suggestion view type
export interface PracticeSuggestion {
    practice: PracticeOption;
    pending_ideal: number;
    total_practice: number;
    is_active: boolean;
}

// Active practice view type
export interface ActivePracticeView {
    practice: PracticeOption;
    is_active: true;
    current_selected_at: string;
    session_practice: number;
    today_practice: number;
    total_practice: number;
}

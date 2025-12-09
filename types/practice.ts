import { Tables } from './database';

export type PracticeOption = Tables<'practice_options'>;
export type UserPractice = Tables<'user_practice'>;

export interface PracticeWithUserProgress extends PracticeOption {
    userProgress?: UserPractice;
}

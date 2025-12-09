export type ScreenType = 'info' | 'multiple_choice_single' | 'multiple_choice_multi' | 'ordering' | 'matching';

export interface BaseScreenContent {
    explanation?: string;
}

export interface InfoScreenContent extends BaseScreenContent {
    title?: string;
    body: string;
}

export interface Option {
    id: string;
    text: string;
    explanation?: string;
}

export interface MultipleChoiceSingleContent extends BaseScreenContent {
    question: string;
    options: Option[];
    correct: string; // Option ID
}

export interface MultipleChoiceMultiContent extends BaseScreenContent {
    question: string;
    options: Omit<Option, 'explanation'>[];
    correct: string[]; // Option IDs
}

export interface OrderItem {
    id: string;
    content: string; // text
}

export interface OrderingContent extends BaseScreenContent {
    instructions: string;
    items: OrderItem[];
    correct_order: string[]; // Order of IDs
}

export interface MatchPair {
    left_id: string;
    right_id: string;
}

export interface MatchingContent extends BaseScreenContent {
    instructions: string;
    left: OrderItem[];
    right: OrderItem[];
    pairs: MatchPair[];
}

export type ScreenContent =
    | ({ type: 'info' } & InfoScreenContent)
    | ({ type: 'multiple_choice_single' } & MultipleChoiceSingleContent)
    | ({ type: 'multiple_choice_multi' } & MultipleChoiceMultiContent)
    | ({ type: 'ordering' } & OrderingContent)
    | ({ type: 'matching' } & MatchingContent);

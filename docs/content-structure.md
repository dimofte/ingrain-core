# Content Structure

The content is composed of courses, like NVC, active listening etc. Each course contains sections and each section contains lessons. 
The lessons are atomic in the sense that they must be done in one sitting. 
Each lesson is composed of multiple screens, in sequence, like in Duolingo. 
A screen contains either an exercise or some information (1-3 paragraphs).

## Lesson types

Lessons are split into 2 main cathegories: theory (new info) and practice (only exercises). 

### Theory
These lessons contain new information, but they also contain multiple choice quizzes, for two reasons:
1. to help info retaining (2-3 questions per lesson)
2. or bring focus to the next point (leading questions, like "can you guess why X happens", followed by explanations)

### Practice
Contain various types of exercises (see next section). 
A few are theory-focused to improve memorization. 
Most exercises help with creating patterns of thinking (e.g. "identify possible feelings behind the next statement...")
Some exercises are in series, building up to a micro-scenario.

## Exercise types (UI perspective)

### Base classes

- Multiple choice, multiple answers (“multi-select”).   
  - Should support both long and short answers. They should maybe look like buttons, separate lines for long answers, same line for short ones.  
- Multiple choice, single answer (“select”). Should support both long and short answers  
- Ordering (phrases, fragments, words)  
- 2-column matching

### Variations (not scope of the MVP)

- Timed exercises (same as above, but add a time bar)  
- 2 choices, single answer (2 bigger cards). Can be useful for a quick series, like micro-scenarios  
- Multi-select bingo style: a matrix where the user can pick answers (e.g. red-flag list, possible needs, feelings expressed)
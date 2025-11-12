# eql - Product Requirements Document

**Author:** BD
**Date:** 2025-11-08
**Version:** 1.0

---

- [eql - Product Requirements Document](#eql---product-requirements-document)
  - [Executive Summary](#executive-summary)
    - [What Makes This Special](#what-makes-this-special)
  - [Project Classification](#project-classification)
  - [Success Criteria](#success-criteria)
    - [MVP Success Metrics](#mvp-success-metrics)
    - [Validation Threshold](#validation-threshold)
  - [Product Scope](#product-scope)
    - [MVP - Minimum Viable Product](#mvp---minimum-viable-product)
    - [Growth Features (Post-MVP)](#growth-features-post-mvp)
    - [Vision (Future)](#vision-future)
  - [Web Application Specific Requirements](#web-application-specific-requirements)
    - [Platform \& Technology Stack](#platform--technology-stack)
    - [Progressive Web App Requirements](#progressive-web-app-requirements)
  - [User Experience Principles](#user-experience-principles)
    - [Design Philosophy](#design-philosophy)
    - [Critical User Flows](#critical-user-flows)
  - [Functional Requirements](#functional-requirements)
    - [1. Learning \& Content Delivery](#1-learning--content-delivery)
    - [2. Progress, Navigation \& Engagement](#2-progress-navigation--engagement)
    - [3. Real-World Practice \& Homework](#3-real-world-practice--homework)
    - [4. Authentication \& Account Management](#4-authentication--account-management)
  - [Non-Functional Requirements](#non-functional-requirements)
    - [Performance](#performance)
    - [Security](#security)
    - [Scalability](#scalability)
    - [Accessibility](#accessibility)
  - [Implementation Planning](#implementation-planning)
    - [Epic Breakdown Required](#epic-breakdown-required)
  - [References](#references)
  - [Risks \& Open Questions (from Product Brief)](#risks--open-questions-from-product-brief)
  - [Next Steps](#next-steps)

---

## Executive Summary

eql is a microlearning platform designed to transform communication insights into lasting behavioral change, bridging the critical gap between understanding communication concepts and habitually applying them in real-life relationships.

The platform serves individuals who have maybe consumed communication skills content (workshops, books, courses) but struggle to integrate these insights into their daily interactions. Through a dual-layer system of daily micro-lessons (3-6 minutes) and real-world homework assignments, eql guides users through extended practice periods until new communication patterns become automatic.

### What Makes This Special

**The Product Magic:** eql's unique value lies in transforming the "knowing-doing gap" - that frustrating moment when someone knows they should use active listening but defaults to old patterns in emotionally charged conversations. The magic moment is when a user catches themselves naturally applying a communication technique without conscious effort, realizing the new pattern has become habitual.

This isn't another content app - it's a **behavior change system** that hand-holds users through the weeks and months needed for true habit formation.

---

## Project Classification

**Technical Type:** Web Application (PWA)

**Domain:** EdTech / Personal Development / Behavior Change

**Complexity:** Medium-High

**Project Characteristics:**
- **Platform:** Web-first Progressive Web App with future native mobile expansion
- **Architecture:** Expo, React Native and React Native Web, and Tamagui for cross-platform UI
- **Backend:** Supabase (PostgreSQL, Authentication, Real-time)
- **Content Delivery:** Lesson engine with adaptive practice and homework system
- **Engagement Model:** Daily micro-lessons + gamification + habit formation

---

## Success Criteria

### MVP Success Metrics

**Engagement:**
- **25%+ course completion rate** - At least 25% of users complete 75%+ of Active Listening course
- **30% weekly active users** - 30% of first-month cohort use app 4+ times per week
- **3+ homework practices per week** - Users self-report applying practices in real conversations

**Impact (Qualitative):**
- Personal transformation stories from user interviews showing real-world application
- Users report progressively easier application of learned communication skills
- Relationship improvements indicated through qualitative feedback
- Creator (BD) validation through personal dogfooding experience

### Validation Threshold

MVP is considered **validation-ready for scaling** when:
1. 25%+ users complete 75%+ of active listening course
2. User interviews reveal consistent real-world behavior change stories
3. BD's personal experience validates the system works
4. Users proactively share app with friends/partners
5. Engagement patterns suggest willingness to pay for additional content

---

## Product Scope

### MVP - Minimum Viable Product

**Content:**
- **Active Listening Course** - Fully developed with simple linear progression (sections → units → lessons)
- **[OPTIONAL] NVC Course** - If lesson creation workflow proves efficient

**Platform:**
- Web PWA with mobile-like experience
- Unified React Native Web codebase for future native app expansion

**Core Mechanics:**
1. **Lesson System** - 3-6 minute lessons mixing theory and bite-sized exercises
2. **Practice Engine** - One-per-screen exercises (individual or scenario-based series)
3. **Progress Tracking** - Linear path showing sections/units/lessons completed
4. **Homework Selection** - Users choose daily real-world practices to apply
5. **Streak Tracking** - Visual indicator of consecutive practice days
6. **Notifications** - Push reminders for daily habit formation
7. **Adaptive Repetition** - Retry mechanism for failed exercises

**User Journey:**
- Onboarding: Shared URL → Supabase auth → welcome screen → first lesson
- Daily cycle: notification → app → lesson → homework selection
- Progress visualization: completed/current/upcoming content

### Growth Features (Post-MVP)

- Additional skill modules (Feedback, Conflict Resolution, Emotional Intelligence)
- Native iOS/Android apps leveraging existing React Native codebase
- Social accountability features (practice partners, shared progress)
- Advanced gamification (achievements, challenges, milestones)
- Meta-lessons on skill acquisition psychology
- Analytics dashboard showing behavior change trends

### Vision (Future)

- Corporate/professional communication track
- Content creation tools for coaches and therapists
- AI-driven personalized content and problem solving
- Multi-language support
- Community features and user-generated content

---

## Web Application Specific Requirements

### Platform & Technology Stack

**Frontend:**
Focusing on code reuse between the mobile and web apps. 
- React Native and React Native Web
- Tamagui UI - universal components
- Responsive design optimized for mobile-first
- PWA capabilities: offline lesson access, push notifications, home screen installation

**Backend:**
- Supabase PostgreSQL for all data persistence
- Supabase Auth for authentication (email/password initially, social auth future)
- Supabase Real-time for live progress updates (if needed)
- Edge functions for lesson content delivery and progress tracking


### Progressive Web App Requirements

**Must Support:**
- Add to home screen with custom icon
- Offline access to completed lesson content
- Push notifications for daily reminders (configurable timing)
- App-like navigation (no browser chrome when launched from home screen)
- Fast initial load (<3 seconds on 3G)

**Acceptance Criteria:**
- PWA passes Lighthouse audit (90+ score)
- Works offline for previously accessed lessons
- Notifications arrive reliably at scheduled times
- User can complete lessons without internet after initial load

---

## User Experience Principles

### Design Philosophy

**Visual Personality:** Clean, calming, and focused - minimizing distractions to maintain attention on learning and practice. The UI should feel like a supportive companion, not a demanding task list.

**Tone:** Encouraging and patient, recognizing that behavior change is hard. Celebrate progress, normalize setbacks.

**Key Interaction Patterns:**

1. **Frictionless Daily Flow** - User can complete daily lesson in 2 taps from notification
2. **Progressive Disclosure** - Show only what's needed for current step, avoid overwhelming
3. **Clear Progress Feedback** - Visual indicators show exactly where user is in their journey
4. **Bite-Sized Everything** - Each screen = one micro-concept/idea or one exercise

### Critical User Flows

**First-Time User (Onboarding):**
1. Click shared URL → Land on welcome page
2. See 30-second explanation of long-term practice philosophy
3. Authenticate via Supabase (email/password)
4. View brief tour of lesson structure (not MVP scope!)
5. Start first lesson

**Returning User (Daily Engagement):**
1. Receive notification at preferred time
2. Tap notification → App opens to homework status check and new homework selection
3. See visual map of sections/units/lessons
4. Complete the next 1-3 lessons (3-15 minutes)
4. View updated progress and streak

---

## Functional Requirements

### 1. Learning & Content Delivery

**Core Capability:** Users can access and complete structured lessons composed of information screens and interactive exercises, organized into courses, sections, and lessons.

**Content Structure:**
- **Course** → **Section** → **Lesson** → **Screen**
- Each lesson is atomic (completed in one sitting)
- Each lesson contains multiple screens in sequence (Duolingo-style)
- Screen types: Information screens (1-3 paragraphs) or Exercise screens

**Lesson Types:**
- **Theory Lessons:** Introduce new concepts with embedded quiz exercises for retention and focus
- **Practice Lessons:** Focus on pattern-building exercises and micro-scenarios

**User Stories:**

**US-1.1: Navigate Course Structure**
- As a user, I want to browse the course structure and understand my learning path
- **AC:**
  - User can view courses (Active Listening, optionally NVC)
  - Each course contains sections with clear progression
  - Each section contains multiple lessons
  - Structure is hierarchical and intuitive
  - User can see which lessons are complete/current/locked

**US-1.2: Complete Lessons Screen-by-Screen**
- As a user, I want to progress through lessons one screen at a time
- **AC:**
  - Lesson displays one screen at a time (information or exercise)
  - User taps "Continue" or "Next" to advance after information screens
  - User must complete exercise (correctly or not) before advancing
  - Linear flow - cannot skip ahead within a lesson
  - Lessons are atomic - must be completed in one sitting
  - If user exits mid-lesson, they must restart the lesson from beginning next time

**US-1.3: View Information Screens**
- As a user, I want to read theory and concepts presented in bite-sized chunks
- **AC:**
  - Information screens display 1-3 paragraphs of content
  - Text is readable on mobile (minimum 16px, good contrast)
  - Simple "Continue" button to advance
  - Clean, distraction-free presentation

**US-1.4: Complete Multiple Choice Exercises (Single Answer)**
- As a user, I want to answer multiple choice questions with one correct answer
- **AC:**
  - Question displayed clearly at top
  - 2-4 answer choices presented
  - Short answers displayed inline, long answers on separate lines
  - User selects one answer
  - Immediate feedback: correct (green) or incorrect (red)
  - Incorrect answers show explanation
  - User proceeds to next screen regardless of correctness (failed exercises tracked for later retry)

**US-1.5: Complete Multiple Choice Exercises (Multiple Answers)**
- As a user, I want to select all correct answers from a list
- **AC:**
  - Question indicates multiple answers needed ("Select all that apply")
  - Answer choices have checkboxes instead of radio buttons
  - User can select multiple answers
  - Submit button to check answers
  - Immediate feedback showing which selections were correct/incorrect
  - User proceeds to next screen regardless of correctness (failed exercises tracked for later retry)

**US-1.6: Complete Ordering Exercises**
- As a user, I want to arrange items in the correct sequence
- **AC:**
  - Items presented in random order (phrases, fragments, or words)
  - User can drag/reorder items or use up/down buttons
  - Submit when ready
  - Feedback shows correct sequence
  - User proceeds to next screen regardless of correctness (failed exercises tracked for later retry)

**US-1.7: Complete Matching Exercises**
- As a user, I want to match items from two columns
- **AC:**
  - Two columns presented (e.g., feelings and needs)
  - User connects items from left column to right column via tap-to-pair
  - Submit button when all pairs are made
  - Feedback shows which pairs were correct/incorrect
  - User proceeds to next screen regardless of correctness (failed exercises tracked for later retry)

**US-1.8: Experience Theory Lessons**
- As a user, I want theory lessons to teach me new concepts with embedded quizzes
- **AC:**
  - Theory lessons alternate between information screens and quiz exercises
  - 2-3 quiz questions per theory lesson for retention
  - Leading questions before explanations (e.g., "Can you guess why X happens?")
  - Quizzes are contextual to theory just presented
  - Lesson marked complete after all screens finished

**US-1.9: Experience Practice Lessons**
- As a user, I want practice lessons that build thinking patterns through exercises
- **AC:**
  - Practice lessons contain multiple exercises (minimal theory)
  - Exercises focus on pattern recognition (e.g., "identify feelings behind this statement")
  - Some exercises form series building to micro-scenarios
  - Realistic scenarios relevant to personal relationships
  - Immediate feedback on exercise responses
  - Lesson marked complete when all exercises finished

**US-1.10: Adaptive Exercise Repetition**
- As a user, I want to retry exercises I struggled with to ensure mastery
- **AC:**
  - System tracks which exercises were failed
  - Failed exercises reappear in future practice lessons
  - User can re-attempt until correct
  - Maximum 2-3 retries per lesson cycle (avoid endless loops)
  - Clear indication when exercise is a retry ("Let's practice this again")

### 2. Progress, Navigation & Engagement

**Core Capability:** Users can navigate courses, track their progress, and stay motivated through visual feedback and gamification.

**User Stories:**

**US-2.1: View Progress Dashboard**
- As a user, I want to see my learning status at a glance
- **AC:**
  - Main screen shows current course and section
  - Displays current streak count prominently
  - Shows active homework practice (if selected)
  - Quick access to next incomplete lesson
  - Visual indicators of overall progress

**US-2.2: Navigate Course Structure**
- As a user, I want to browse and understand the course organization
- **AC:**
  - Visual map/list shows sections and lessons within current course
  - Completed lessons marked with checkmark
  - Current lesson highlighted
  - Locked future lessons visible but not clickable (linear progression)
  - Completion percentage shown per section
  - Map scrollable/navigable on mobile

**US-2.3: Track Daily Streaks**
- As a user, I want to maintain and celebrate consecutive days of practice
- **AC:**
  - Streak counter visible on main screen
  - Streak increments when user completes ≥1 lesson in a day
  - Streak resets if user misses a day
  - Milestone achievements at 7, 14, 30, 60, 90 days with congratulatory messages
  - Visual badges for achieved milestones

**US-2.4: Restart Abandoned Lessons**
- As a user, I want to restart a lesson if I exit mid-way through
- **AC:**
  - Lessons are atomic and must be completed in one sitting
  - If user exits mid-lesson, the lesson shows as incomplete
  - User must restart lesson from beginning on next attempt
  - No partial progress saved within lessons

**US-2.5: Receive Daily Notifications**
- As a user, I want reminders to maintain my daily learning habit
- **AC:**
  - User sets preferred notification time during onboarding
  - Daily notification arrives at scheduled time
  - Notification includes encouraging message
  - Tapping notification opens app directly to next lesson or homework status
  - User can adjust notification time in settings
  - User can disable notifications if desired

### 3. Real-World Practice & Homework

**Core Capability:** Users can select and track homework practices to apply in real-life conversations.

**User Stories:**

**US-3.1: Select Daily Homework**
- As a user, I want to choose a homework practice to apply throughout my day
- **AC:**
  - After completing lesson, user presented with 2-3 relevant homework options
  - Homework tied to skills covered in recent lessons
  - User can select one practice
  - Homework saved to user profile with date selected

**US-3.2: View Active Homework**
- As a user, I want to see what practice I'm working on today
- **AC:**
  - Active homework displayed on main screen
  - Homework described in clear, actionable terms
  - User can view example scenarios for the practice

**US-3.3: Self-Report Homework Completion**
- As a user, I want to log when I applied my homework practice in real life
- **AC:**
  - User can mark homework as "practiced" with simple tap
  - System tracks frequency of homework completion
  - User can log multiple practice instances per day
  - Weekly summary shows homework completion rate

### 4. Authentication & Account Management

**Core Capability:** Users can securely access their account and maintain progress across sessions.

**User Stories:**

**US-5.1: Create Account**
- As a new user, I want to create an account to save my progress
- **AC:**
  - User can sign up with email and password via Supabase Auth
  - Email verification sent (optional for MVP)
  - Account created and user logged in automatically
  - User redirected to onboarding flow

**US-5.2: Login to Existing Account**
- As a returning user, I want to log in to access my progress
- **AC:**
  - User can log in with email/password
  - Invalid credentials show clear error message
  - Successful login redirects to last active lesson or home screen
  - Session persists across app closes (remember me)

**US-5.3: Session Persistence**
- As a user, I don't want to log in every time I open the app
- **AC:**
  - User remains logged in for 30 days
  - Session refreshed on each app open
  - User can manually log out from settings
  - Sensitive actions require re-authentication (future: account deletion)

---

## Non-Functional Requirements

### Performance

**Load Times:**
- Initial app load: <3 seconds on 3G connection
- Lesson content load: <2 seconds
- Exercise submission response: <500ms
- Progress sync: <1 second

**Offline Capability:**
- Previously accessed lessons available offline
- Progress queued and synced when connection restored
- Graceful degradation when offline (clear user feedback)

**Acceptance Criteria:**
- Lighthouse performance score: 90+
- Web Vitals: LCP <2.5s, FID <100ms, CLS <0.1
- PWA functionality works 100% of time when offline content cached

### Security

**Authentication:**
- Supabase Auth handles all authentication flows
- Passwords hashed and never stored in plain text
- Row Level Security (RLS) in Supabase enforces user data isolation
- Session tokens expire and refresh appropriately

**Data Privacy:**
- User progress data accessible only to authenticated user
- No sharing of personal data without explicit consent
- Homework practice logs private to user (no external sharing in MVP)

**Acceptance Criteria:**
- Only authenticated users can access lesson content
- User A cannot view User B's progress or data
- All API calls require valid authentication token
- SQL injection not possible (Supabase RLS + parameterized queries)

### Scalability

**MVP Targets:**
- Support 100-500 concurrent users (beta testing scale)
- Handle 10-20 lesson completions per second
- Database able to store 1000+ users' progress data

**Future Considerations:**
- Supabase PostgreSQL can scale to 10K+ users with proper indexing
- Lesson content served from CDN for 100K+ users (future)
- No immediate need for caching layer at MVP scale

**Acceptance Criteria:**
- App performs well with 500 simultaneous users during beta
- Database queries optimized (proper indexes on user_id, lesson_id)
- No N+1 query problems in lesson loading

### Accessibility

**MVP Focus:**
- Keyboard navigable (all interactive elements)
- High contrast text (WCAG AA minimum)
- Screen reader compatible for core flows
- Touch targets minimum 44x44px for mobile

**Future Enhancements (post-MVP):**
- Full WCAG AAA compliance
- Alternative text for all images
- Closed captions for any future video content

**Acceptance Criteria:**
- User can complete a lesson using only keyboard
- Color is not the only indicator of state (e.g., errors)
- Font sizes readable on mobile (minimum 16px body text)

---

## Implementation Planning

### Epic Breakdown Required

This PRD contains detailed requirements that must be decomposed into implementable epics and user stories sized for 200k token context limit.

**Recommended Epics:**
1. **User Authentication & Onboarding** - Account creation, login, welcome flow
2. **Lesson Engine & Content Delivery** - Core lesson system with multiple exercise types, screen-by-screen progression, adaptive repetition
3. **Progress, Navigation & Engagement** - Progress dashboard, course navigation, streaks, milestones, notifications
4. **Homework & Real-World Practice** - Homework selection, tracking, self-reporting
5. **PWA Infrastructure** - Offline support, push notifications, installability

**Next Step:** Run `/bmad:bmm:workflows:create-epics-and-stories` to generate epic breakdown document.

---

## References

- **Product Brief:** [docs/product-brief-eql-2025-11-07.md](docs/product-brief-eql-2025-11-07.md)
- **Workflow Status:** [docs/bmm-workflow-status.yaml](docs/bmm-workflow-status.yaml)

---

## Risks & Open Questions (from Product Brief)

**Content Creation Risk (HIGH):**
- AI-assisted lesson creation unvalidated
- Mitigation: Month 1-2 prototyping, reduce scope if needed

**Engagement Risk:**
- Daily engagement drop-off after week 2-3
- Mitigation: Month 4 dogfooding, beta testing feedback iteration

**Impact Validation Risk:**
- Behavioral change may not occur despite engagement
- Mitigation: Qualitative interviews, homework tracking, creator validation

**Open Questions:**
1. Optimal lesson length: 3-6 min vs 2-3 min vs 7-10 min?
2. Homework tracking mechanism without feeling surveillance-like?
3. Section/unit structure depth for Active Listening course?

---

## Next Steps

1. **Epic & Story Breakdown** - Run: `/bmad:bmm:workflows:create-epics-and-stories`
2. **UX Design** - Run: `/bmad:bmm:workflows:create-ux-design` for detailed UI flows
3. **Architecture** - Run: `/bmad:bmm:workflows:create-architecture` for technical design decisions

---

_This PRD captures the essence of **eql** - transforming the knowing-doing gap in communication skills into lasting behavioral change through daily practice and real-world application._

_Created through collaborative discovery between BD and AI Product Manager (John)._

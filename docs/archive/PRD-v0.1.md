# eql - Product Requirements Document

> **Historical note (2026-11-08):** this document predates the move from Supabase to Fastify + Better Auth + Drizzle + PostgreSQL. Mentions of Supabase below describe the original plan, not the current stack. Current stack: `architecture.md`, `project-context.md`.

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

Can be found in epics.md (same folder)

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

- **Product Brief:** [docs/archive/product-brief-eql-2025-11-07.md](docs/archive/product-brief-eql-2025-11-07.md)
- **Workflow Status:** [docs/archive/bmm-workflow-status.yaml](docs/archive/bmm-workflow-status.yaml)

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

# Product Brief: eql

**Date:** 2025-11-07
**Author:** BD
**Context:** Personal/Community Product - Behavior Change Platform

---

## Executive Summary

eql is a microlearning platform designed to transform communication insights from workshops and content into lasting behavioral change. Unlike traditional learning apps that focus on knowledge retention, eql guides users through extended practice periods to cement skills like active listening, non-violent communication, and effective feedback into habitual patterns. The platform addresses the critical gap between learning about communication concepts and actually integrating them into daily life, especially in personal relationships.

---

## Core Vision

### Problem Statement

People consume communication skills content through videos, workshops, and courses, discovering valuable concepts like active listening, non-violent communication, and feedback techniques. However, these insights rarely translate into lasting behavioral change. The problem isn't lack of knowledge - it's the absence of a structured, long-term practice system that hand-holds users through the integration process until new communication patterns become habitual.

The cost of this gap is significant: relationships suffer from poor communication, conflicts escalate unnecessarily, and the investment in learning (time, money, emotional energy) yields minimal real-world impact. Users are left frustrated, knowing what good communication looks like but unable to consistently practice it when it matters most - in their closest personal relationships.

### Why Existing Solutions Fall Short

**Skillsta** (the only existing microlearning app for soft skills) takes a content-delivery approach focused on quick, entertaining information consumption. While it validates that users will engage with microlearning for soft skills, it prioritizes breadth over depth - delivering surface-level insights without the sustained practice, deep understanding, or real-world application needed for actual behavioral change. Users consume content but don't integrate it into their lives.

**Workshops and courses** provide valuable insights and frameworks for communication skills, but they end when the session ends. There's no systematic follow-through, no long-term daily practice structure, and no hand-holding through the difficult weeks when old patterns compete with new ones. The gap between learning a concept in a workshop and applying it consistently in emotionally charged real-life conversations remains unbridged.

**Self-help books and video content** deliver knowledge and inspiration but lack any practice system. Users have "aha moments" while consuming content, then struggle to remember or apply techniques when they actually need them. There's no accountability, no structured progression, and no feedback loop to ensure integration.

None of these solutions address the critical gap between "I understand this concept" and "this is now how I naturally communicate." They focus on knowledge transfer, not habit formation.

### Proposed Solution

eql creates a long-term practice system that transforms communication insights into habitual behaviors through a dual-layer approach: **daily micro-lessons** (3-6 minutes) combined with **real-world homework assignments**.
It mostly tries to address the transitions from unconscious incompetence to conscious competence.

**Daily Learning Experience:**
Users open the app (via notification reminder or habit), see their progress map (visual path similar to Duolingo's skill tree), and engage with the next lesson. Each lesson blends theory and exercises:
- Theory-heavy lessons include 3-4 short exercises to reinforce retention
- Practice-focused lessons provide separate exercises or scenario-based series
- All exercises are bite-sized, one per screen, keeping engagement high

**Real-World Integration:**
After lessons, users select concrete homework practices to apply consciously throughout their day - like "put away your phone when someone is talking to you" or "practice using 'I' statements in one conversation." This bridges the critical gap between app learning and real-life behavior change.

**Skill Tree Architecture:**
Communication skills are broken down into granular sub-skills organized in a prerequisite-based tree (inspired by Civilization's tech tree). Users can personalize their learning path based on prerequisites, ensuring foundational concepts are solid before advancing. For example, basic listening barriers must be mastered before advanced active listening techniques.

**Long-Term Engagement:**
The system keeps users engaged through:
- **Streak mechanics and visual progress** showing accumulated practice
- **Meta-lessons** on skill acquisition psychology, reinforcing that behavioral change takes time
- **Social accountability features** - leveraging that communication skills improve faster when practiced with others (partners, friends, family members learning together)
- **Adaptive repetition** - exercises repeat, especially when mistakes occur, ensuring true mastery not just completion

The "magic moment" is when a user catches themselves naturally using active listening or non-violent communication in a tense conversation with a partner or family member - without having to think about it. The new pattern has become automatic.

---

## Target Users

### Primary Users

**Profile:** Individuals committed to improving their personal relationships who have already been exposed to communication concepts through books, workshops, therapy, or content consumption. They're self-aware enough to recognize their communication patterns need work and motivated enough to commit to a long-term practice process.

**Current behavior:** They attend workshops, watch videos, read books on communication skills. They have "aha moments" of insight but struggle to apply what they've learned consistently. After the initial enthusiasm fades, they revert to old patterns, especially in emotionally charged situations.

**Specific frustrations:**
- "I know I should use 'I' statements, but in the heat of the moment I forget"
- "I learn these great techniques and then never actually practice them"
- "I don't have a system to help me remember and apply what I've learned"
- "By the time I remember to try active listening, the conversation is already derailed"

**What they value most:**
- Practical, real-world application over theoretical knowledge
- Long-term support and accountability
- Tools that work in the messy reality of close relationships
- Evidence of progress and actual behavioral change

**Technical comfort:** Moderate and high - comfortable with apps, willing to engage with daily notifications and structured programs

---

## MVP Scope

### Core Features

**Content Scope:**
- **Active Listening** - Fully developed course with a simple direct progression (not a skill tree)
- [OPTIONAL, if lessons become easy to create] **Non-Violent Communication (NVC)** - Complete learning path covering observations, feelings, needs, and requests framework

**Platform Approach:**
- **Web-first** with Progressive Web App (PWA) capabilities for mobile-like experience
- **Unified codebase** - React Native Web components shared across all platforms, with Next.js providing web-specific features (SSR, SEO, routing)
- Business logic and UI components fully reusable, ensuring consistency and efficiency

**Core Mechanics (MVP):**
1. **Daily lesson system** - 3-6 minute lessons blending theory and exercises
2. **Practice engine** - Bite-sized, one-per-screen individual or scenario-based exercises
3. **Simple progress map** - Not a skill tree yet, just an ordered list of lessons, units (groups of lessons) and sections (groups of units). Users must complete them in order
4. **Homework/practice selection** - Real-world exercises to apply throughout the day
5. **Streak tracking** - Visual indicator of consecutive days of practice
6. **Reminder notifications** - Push notifications to maintain daily habit
7. **Adaptive repetition** - System to retry exercises where mistakes occurred

**User Journey:**
- **Onboarding:** User arrives via shared direct URL → authenticates with Supabase → lands on welcome screen explaining the long-term practice philosophy → clicks to start first lesson
- **Daily engagement cycle:** notification → open app → lesson → homework selection
- **Progress visualization:** Visual map showing completed lessons, current progress, and upcoming content

### Out of Scope for MVP

**Deferred to Future Versions:**
- Native mobile apps (iOS/Android) - PWA provides mobile experience for MVP
- Social accountability features - the mechanism is still being explored
- Additional communication skill modules beyond Active Listening and NVC
- Meta-lessons on skill acquisition psychology
- User-generated content or community features
- Multi-language support
- Advanced analytics and insights dashboard
- The skill tree

### Future Vision

**Post-MVP Expansion:**
- **Additional skill modules:** Feedback techniques, conflict resolution, emotional intelligence, assertiveness, empathetic communication
- **Native mobile apps:** Full iOS and Android apps leveraging the existing React Native codebase
- **Corporate/professional track:** Communication skills adapted for workplace contexts
- **Enhanced social features:** Structured accountability partnerships, shared progress, practice reminders for learning partners
- **Advanced personalization:** AI-driven lesson recommendations based on user progress patterns and challenges
- **Content creation tools:** Allow therapists, coaches, and communication experts to create custom learning paths
- **Integration ecosystem:** Connect with calendar apps, relationship apps, therapy platforms

---

## Technical Preferences

**Architecture:**
- **Monorepo:** Turborepo for managing multiple packages (web app, shared components, business logic)
- **Framework:** Next.js for web app with SSR and SEO capabilities
- **UI Library:** Tamagui for cross-platform UI components (React Native Web compatible)
- **Component sharing:** Maximum code reuse between web and future mobile apps through React Native Web
- **State management:** [To be determined - Tanstack query plus Zustand, Jotai or Redux Toolkit]
- **Backend:** Supabase
- **Database:** Supabase PostgreSQL
- **Authentication:** Supabase

**PWA Capabilities:**
- Push notifications for daily reminders
- Home screen installation
- App-like navigation and experience

---

## Success Metrics & Business Objectives

### Business Vision

eql is being built as an **indie startup** with a bootstrapped, sustainable growth approach. The MVP focuses on proving the core concept - that structured, long-term practice can transform communication insights into lasting behavioral change. Monetization is deferred post-MVP; the current goal is demonstrating engagement and real-world impact that would justify scaling to 10,000+ paying users.

### MVP Success Metrics


**Engagement Metrics:**
- **25%+ course completion rate** - At least 25% of users complete 75% or more of the Active Listening course
- **30% weekly active users** - 30% of fresh users (first month cohort) use the app at least 4 times per week
- **3+ homework practices per week** - Users self-report (in-app) applying at least 3 homework practices per week in real-life conversations


**Impact Indicators (Qualitative):**
- **Personal transformation stories** - Direct interviews with users reveal concrete examples of applying techniques in real conversations
- **Behavioral change evidence** - Users find it progressively easier to apply the learned communication skills
- **Relationship improvements** - Qualitative feedback indicates reduced conflicts, deeper connections, or improved understanding with partners/family
- **Creator validation** - BD's own experience shows measurable improvement in communication patterns and relationship quality

**Future Metrics (Post-MVP):**
- Homework practice completion rates (what % of selected daily practices are actually attempted)
- Time-to-competence formation (how many days/weeks before techniques become easy to apply)
- Skill retention over time (do users maintain improvements 3-6 months later)
- Cross-skill progression (do users who complete one skill continue to others)
- Social feature engagement (if implemented, how many users practice with partners/friends)

### Success Threshold

The MVP is considered **validation-ready for scaling** when:
1. 25%+ of users complete 75%+ of the active listening course
2. User interviews reveal consistent stories of real-world behavior change
3. BD's personal experience demonstrates the system works as designed
4. Users proactively share the app with friends/partners due to perceived value
5. Engagement patterns suggest users would pay for additional content/features

---

## Timeline & Development Approach

### Development Capacity
- **Time commitment:** 20-30 hours per week
- **Expected MVP timeline:** 3-5 months to first user-ready version
- **Approach:** Indie/bootstrapped development, building iteratively with personal usage informing design decisions

### Key Milestones
1. **Month 1:** Core architecture, partial lesson UI, core lesson engine prototype
2. **Month 2:** Lesson engine good enough, first 5 lessons ready, lesson UI complete
3. **Month 3:** Progress tracking, complete Active Listening module content
4. **Month 4:** PWA setup, notifications, personal dogfooding period (BD uses the app daily to validate engagement and identify issues)
5. **Month 5:** Homework system. Beta testing with 10-20 close friends/network, iterate based on feedback

---

## Risks & Assumptions

### Critical Assumptions

**User Behavior Assumptions:**
1. **Microlearning for soft skills works** - Partially validated by Skillsta app's existence, though their model is entertainment-focused rather than retention-oriented. eql's differentiation is depth + real-world application over superficial content.
2. **10-15 minutes daily (2-3 lessons) compounds into behavioral change** - This assumes spaced repetition + real-world homework over months creates lasting habits. Unproven at this scale for communication skills specifically.
3. **Users will actually do homework practices** - The app's core hypothesis depends on users bridging in-app learning to real conversations. If users only do lessons and skip application, the behavior change won't happen.
4. **PWA is sufficient for mobile experience** - Assumes users won't demand native apps for MVP, and PWA capabilities (offline, notifications, home screen) provide enough app-like feel.

### Key Risks

**Content Creation Risk (HIGH PRIORITY):**
- **Concern:** AI-assisted lesson creation process hasn't been validated yet. If creating engaging, pedagogically sound lessons is too time-intensive, the 3-5 month timeline becomes unrealistic.
- **Mitigation:** Months 1-2 focus on prototyping lesson creation workflow. If manual effort is too high, consider reducing MVP content scope or exploring content partnerships.

**Engagement Risk:**
- **Concern:** Long-term daily engagement is unproven. Users might start enthusiastically but drop off after week 2-3 when novelty fades.
- **Mitigation:** Personal dogfooding period (Month 4) to experience engagement challenges firsthand. Early beta testing to identify drop-off points. Iterative improvement of gamification and reminder systems based on real usage patterns.

**Impact Validation Risk:**
- **Concern:** Real-world behavioral change might not occur even with high engagement. Users could complete lessons but not integrate skills into actual conversations.
- **Mitigation:** Qualitative interviews during beta testing specifically probing for real-world application stories. Track homework selection/completion patterns. BD's own experience as primary validation signal.

**Solo Founder Execution Risk:**
- **Concern:** Building this alone while bootstrapping could lead to burnout or scope creep that extends timeline indefinitely.
- **Mitigation:** Ruthless MVP scope discipline. Regular check-ins on timeline and willingness to cut features to ship. Focus on "good enough" over "perfect" for first version.

### Open Questions to Resolve

1. **Lesson length optimization:** Is 3-6 minutes truly the sweet spot, or should it be shorter (2-3 min) or longer (7-10 min)?
2. **Homework mechanism:** How do we track/verify that users are actually doing real-world practices without making it feel like surveillance?
3. **Skill tree complexity:** How many sub-skills per main skill (Active Listening, NVC) before it becomes overwhelming vs too shallow?
4. **Content partnerships:** Should we consider partnering with communication coaches/therapists for content creation, or build everything in-house?

---

---

_This Product Brief captures the vision and requirements for **eql**._

_It was created through collaborative discovery and reflects the unique needs of this indie startup project._

_**Next Phase:** PRD (Product Requirements Document) will break down these requirements into detailed user stories, features, and acceptance criteria for implementation._

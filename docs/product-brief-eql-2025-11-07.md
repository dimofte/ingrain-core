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

**Duolingo-style apps** focus on knowledge retention and gamified repetition, but lack the depth needed for behavioral transformation. They teach concepts but don't guide real-world application or provide accountability over the extended timeline needed for habit formation.

**Imprint and similar apps** excel at making information stick visually, but remain content-focused rather than practice-focused. They help you remember concepts, not integrate them into your life.

**Workshops and courses** provide valuable insights but end when the session ends. There's no systematic follow-through, no daily practice structure, and no hand-holding through the difficult weeks when old patterns compete with new ones.

None of these solutions bridge the critical gap between "I understand this concept" and "this is now how I naturally communicate."

### Proposed Solution

eql creates a long-term practice system that transforms communication insights into habitual behaviors through a dual-layer approach: **daily micro-lessons** (3-6 minutes) combined with **real-world homework assignments**.

**Daily Learning Experience:**
Users open the app (via notification reminder or habit), see their progress map (visual path similar to Duolingo's skill tree), and engage with the next lesson. Each lesson blends theory and exercises:
- Theory-heavy lessons include 3-4 short exercises to reinforce retention
- Exercise-focused lessons provide scenario-based practice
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

**Technical comfort:** Moderate to high - comfortable with apps, willing to engage with daily notifications and structured programs

---

## MVP Scope

### Core Features

**Content Scope:**
- **Active Listening** - Fully developed skill tree with prerequisite-based progression, including sub-skills like removing listening barriers, reflective listening, and paraphrasing
- **Non-Violent Communication (NVC)** - Complete learning path covering observations, feelings, needs, and requests framework

**Platform Approach:**
- **Web-first** with Progressive Web App (PWA) capabilities for mobile-like experience
- **Unified codebase** - React Native Web components shared across all platforms, with Next.js providing web-specific features (SSR, SEO, routing)
- Business logic and UI components fully reusable, ensuring consistency and efficiency

**Core Mechanics (MVP):**
1. **Daily lesson system** - 3-6 minute lessons blending theory and exercises
2. **Exercise engine** - Bite-sized, one-per-screen scenario-based practice
3. **Visual progress map** - Skill tree showing completed lessons and available paths
4. **Homework/practice selection** - Real-world exercises to apply throughout the day
5. **Streak tracking** - Visual indicator of consecutive days of practice
6. **Reminder notifications** - Push notifications to maintain daily habit
7. **Adaptive repetition** - System to retry exercises where mistakes occurred

**User Journey:**
- Onboarding that explains the long-term practice philosophy
- Selection of first skill path (Active Listening or NVC)
- Daily engagement cycle: notification → lesson → homework selection
- Progress visualization showing skill mastery over weeks

### Out of Scope for MVP

**Deferred to Future Versions:**
- Native mobile apps (iOS/Android) - PWA provides mobile experience for MVP
- Social accountability features - the mechanism is still being explored
- Additional communication skill modules beyond Active Listening and NVC
- Advanced gamification features
- Meta-lessons on skill acquisition psychology
- User-generated content or community features
- Multi-language support
- Advanced analytics and insights dashboard

### Future Vision

**Post-MVP Expansion:**
- **Additional skill modules:** Feedback techniques, conflict resolution, emotional intelligence, assertiveness, empathetic communication
- **Native mobile apps:** Full iOS and Android apps leveraging the existing React Native codebase
- **Corporate/professional track:** Communication skills adapted for workplace contexts
- **Enhanced social features:** Structured accountability partnerships, shared progress, practice reminders for learning partners
- **Advanced personalization:** AI-driven lesson recommendations based on user progress patterns and challenges
- **Content creation tools:** Allow therapists, coaches, and communication experts to create custom learning paths
- **Integration ecosystem:** Connect with calendar apps, relationship apps, therapy platforms

### MVP Success Criteria

The MVP will be considered successful if:
- Users complete at least 70% of lessons they start within 30 days
- Average streak length reaches 7+ consecutive days within first month
- Users report applying at least 3 homework practices per week in real conversations
- 40%+ of users who complete one full skill section (Active Listening or NVC) continue to the second section
- Qualitative feedback indicates users feel behavioral change is occurring, not just knowledge acquisition

---

## Technical Preferences

**Architecture:**
- **Monorepo:** Turborepo for managing multiple packages (web app, shared components, business logic)
- **Framework:** Next.js for web app with SSR and SEO capabilities
- **UI Library:** Tamagui for cross-platform UI components (React Native Web compatible)
- **Component sharing:** Maximum code reuse between web and future mobile apps through React Native Web
- **State management:** [To be determined - consider Zustand, Jotai, or React Context based on complexity]
- **Backend:** [To be determined in architecture phase]
- **Database:** [To be determined in architecture phase]
- **Authentication:** [To be determined in architecture phase]

**PWA Capabilities:**
- Offline lesson access for completed content
- Push notifications for daily reminders
- Home screen installation
- App-like navigation and experience

---

## Status & Next Steps

**Current Status:** In Progress - Core vision, problem statement, solution approach, target users, MVP scope, and technical preferences defined.

**Still to Complete:**
- Success metrics & business objectives
- Timeline expectations and milestones
- Risks and assumptions analysis
- Final refinement and review

**To Resume:** Continue from Step 5/6 of the product-brief workflow - exploring success metrics, timeline constraints, and risk analysis.

---

_This Product Brief captures the vision and requirements for eql._

_It was created through collaborative discovery and reflects the unique needs of this Personal/Community Product project._

_**Note:** This document is in progress. Resume the product-brief workflow with the Analyst agent to complete remaining sections._

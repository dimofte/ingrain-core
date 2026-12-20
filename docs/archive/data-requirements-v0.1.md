# eql - Data Requirements Document

**Purpose:** This document describes all information the app needs to persist, organized purely by **what features require what data to function**.

---

## What the App Needs to Remember

### About Users

**For authentication:**
- User's email address
- When they signed up
- When they last logged in
- Whether they finished the welcome/onboarding flow

**For personalization:**
- User's preferred notification time
- User's timezone
- Whether notifications are enabled
- Display name (optional, future)

---

### About Learning Content

**Courses** need:
- A name and description
- An image or icon
- Whether it's published/available
- How courses should be ordered when displayed

**Sections** within courses need:
- A name and description
- Which course they belong to
- Their order within the course

**Topics** within sections need:
- A name and description
- Which section they belong to
- Their order within the section

**Lessons** within topics need:
- A name
- Which topic they belong to
- Whether it's a theory or practice lesson
- Its order within the topic
- What skills it teaches (for matching homework suggestions)

---

### About Lesson Screens

Each lesson contains multiple screens. The app needs to support these screen types:

**Information screens** contain:
- A title (optional)
- Body text (1-3 paragraphs)

**Single-answer multiple choice** contains:
- A question
- Several answer options
- Which option is correct
- Explanation for all answers (correct and incorrect). Optional.

**Multiple-answer multiple choice** contains:
- A question indicating multiple answers are needed
- Several answer options
- Which options are all correct
- Explanation for the correct combination. Optional

**Ordering exercises** contain:
- Instructions telling user to arrange items
- Items that need to be put in correct order
- What the correct order is
- Explanation of why that order is correct. Optional

**Matching exercises** contain:
- Instructions telling user to match items
- Items on the left side
- Items on the right side
- Which items pair together correctly
- Explanation of correct matches. Optional

---

### About User Progress Through Lessons

**For tracking completion:**
- Which lessons each user has completed
- When they completed each lesson
- How long they spent (optional, for analytics)

**For adaptive repetition:**
- Which exercises each user got wrong
- Current number of retries (optional, for analytics)

---

### About Streaks & Engagement

**For streak tracking:**
- User's current consecutive-day count
- Their all-time longest streak
- The date of their most recent lesson completion
- Whether they've seen the celebration screen for the latest milestone
  
---

### About Homework & Real-World Practice

**Homework options** (content) include:
- A short title
- A 1-2 sentence description of what to practice
- Detailed guidance on how to do it
- 2-3 example scenarios
- Practical tips
- Which skills this practice relates to (as in lessons)

**For each user's homework:**
- Which homework practice they currently have active
- When they selected it
- Which lesson led them to choose it
- How many times they've marked it as practiced, both today and generally
- History of all their past homework (including number of selections and of completions)

**For tracking real-world practice:**
- Each time a user marks their homework as practiced
- When that happened

---

### About Notifications

- Whether each user wants notifications
- What time of day they prefer to receive them
- Which types of notifications they want (lesson reminders, homework reminders)
- When the last notification was sent to them

---

### About Activity History

**For the activity feed:**
- What notable things each user has done (completed lessons, practiced homework, hit milestones)
- When each activity happened

**For weekly summaries:**
- How many lessons user completed each week
- How many times they practiced homework each week
- Whether their streak was maintained that week

---

## Future Features (Not MVP)

These are data needs anticipated for post-MVP features:

- **Social features:** Partner/buddy connections, shared progress, encouragement messages
- **Advanced gamification:** Additional badges, points, leaderboards
- **Content creation:** User-submitted scenarios, community homework ideas
- **Analytics dashboard:** Aggregated learning patterns, skill mastery graphs

---

_This document captures what information must persist to support app features. Use it as the basis for database schema design._

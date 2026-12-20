/**
 * Progress Calculation Utilities
 *
 * Functions for calculating progress percentages across the course hierarchy.
 * Used by useCourseStructure hook and progress display components.
 */

import type { SectionWithTopics, TopicWithLessons } from '@/types';

/**
 * Calculate topic progress as a fraction.
 * @param topic - Topic with lessons
 * @returns Number 0-1 representing completed lessons / total lessons
 */
export function calculateTopicProgress(topic: TopicWithLessons): number {
  if (!topic.lessons.length) return 0;

  const completedLessons = topic.lessons.filter((l) => l.status === 'complete').length;
  return completedLessons / topic.lessons.length;
}

/**
 * Calculate section progress as a fraction.
 * Based on completed topics within the section.
 * For partially complete sections, includes partial progress of active topic.
 *
 * @param section - Section with topics
 * @returns Number 0-1 representing progress through the section
 */
export function calculateSectionProgress(section: SectionWithTopics): number {
  if (!section.topics.length) return 0;

  let completedTopics = 0;

  for (const topic of section.topics) {
    if (topic.status === 'completed') {
      completedTopics++;
    } else if (topic.status === 'active') {
      // Add partial progress for active topic
      completedTopics += calculateTopicProgress(topic);
    }
    // locked topics contribute 0
  }

  return completedTopics / section.topics.length;
}

/**
 * Count the total lessons in a section.
 * Used as the section's weight in the progress bar so segment widths are
 * proportional to real content size (matching the % calculation, which is
 * also lesson-based). A minimum of 1 keeps empty sections visible.
 *
 * @param section - Section with topics
 * @returns Total lesson count (>= 1)
 */
export function calculateSectionWeight(section: SectionWithTopics): number {
  let total = 0;
  for (const topic of section.topics) {
    total += topic.lessons.length;
  }
  return total || 1;
}

/**
 * Calculate overall course progress percentage.
 * Counts all completed lessons across all sections and topics.
 *
 * @param sections - All sections with topics
 * @returns Number 0-100 (percentage)
 */
export function calculateCourseProgressPercent(sections: SectionWithTopics[]): number {
  if (!sections.length) return 0;

  let completedLessons = 0;
  let totalLessons = 0;

  for (const section of sections) {
    for (const topic of section.topics) {
      for (const lesson of topic.lessons) {
        totalLessons++;
        if (lesson.status === 'complete') {
          completedLessons++;
        }
      }
    }
  }

  if (totalLessons === 0) return 0;
  return Math.round((completedLessons / totalLessons) * 100);
}

/**
 * Calculate progress within the current section for gradient display.
 * Used by SectionProgressBar to show partial progress in the current section.
 *
 * @param sections - All sections with topics
 * @returns Number 0-1 representing progress within the current section
 */
export function calculateCurrentSectionProgress(sections: SectionWithTopics[]): number {
  const currentSection = sections.find((s) => s.status === 'current');
  if (!currentSection) return 0;

  return calculateSectionProgress(currentSection);
}

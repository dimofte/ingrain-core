// UI Components - Primitive Tamagui components
// Per architecture: /components/ui/ contains primitives that know nothing about business logic

export { Markdown } from './Markdown';
export type { MarkdownProps } from './Markdown';
export { LoadingSkeleton, AnimatedSkeleton } from './LoadingSkeleton';
export { Spinner } from './Spinner';
export { EmptyState } from './EmptyState';
export { SocialAuthButton } from './SocialAuthButton';
export { TurnstileWidget } from './TurnstileWidget';
export { BackButton } from './BackButton';
export { SegmentedControl } from './SegmentedControl';
export type { SegmentOption } from './SegmentedControl';
export { BottomSheet } from './BottomSheet';
export type { BottomSheetProps } from './BottomSheet';

// Re-export common Tamagui components for convenience
export {
  Button,
  Card,
  Input,
  Text,
  H1,
  H2,
  H3,
  Paragraph,
  XStack,
  YStack,
  Separator,
  Spinner as TamaguiSpinner,
} from 'tamagui';

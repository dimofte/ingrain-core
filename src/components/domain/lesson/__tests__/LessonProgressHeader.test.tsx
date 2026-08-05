import React from 'react';
import { render } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../tamagui.config';
import { LessonProgressHeader } from '../LessonProgressHeader';

// The header's own dependencies are irrelevant to dot colours, and pulling the
// real ones in drags the auth/profile/Supabase stack into the test run.
jest.mock('@/hooks/useUserProfile', () => ({
  useUserProfile: () => ({ data: { can_report: false } }),
}));
jest.mock('@/stores/useFeedbackSheetStore', () => ({
  useFeedbackSheetStore: (select: (state: unknown) => unknown) =>
    select({ open: () => {}, isOpen: false, screenContext: null }),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const Provider = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
);

/** $accentSoft, the red both a lost-live and a completed-incorrect dot use. */
const ACCENT_SOFT = 'rgba(238, 138, 115, 1)';

function dotColor(element: { props: { style?: unknown } }): string | undefined {
  const layers = [element.props.style].flat(3).filter(Boolean) as Record<string, string>[];
  return layers.reduce<string | undefined>(
    (found, layer) => layer?.backgroundColor ?? found,
    undefined
  );
}

describe('LessonProgressHeader', () => {
  it('paints the current dot with the primary colour by default', () => {
    const { getByTestId } = render(
      <Provider>
        <LessonProgressHeader totalScreens={3} currentScreen={1} />
      </Provider>
    );
    expect(dotColor(getByTestId('progress-dot-1'))).not.toBe(ACCENT_SOFT);
  });

  it('reddens the current dot when the screen has already been lost', () => {
    const { getByTestId } = render(
      <Provider>
        <LessonProgressHeader totalScreens={3} currentScreen={1} liveResult="incorrect" />
      </Provider>
    );
    expect(dotColor(getByTestId('progress-dot-1'))).toBe(ACCENT_SOFT);
  });

  it('still paints completed dots from their own results', () => {
    const { getByTestId } = render(
      <Provider>
        <LessonProgressHeader
          totalScreens={3}
          currentScreen={2}
          screenResults={['correct', 'incorrect', null]}
          liveResult="incorrect"
        />
      </Provider>
    );
    expect(dotColor(getByTestId('progress-dot-1'))).toBe(ACCENT_SOFT);
    expect(dotColor(getByTestId('progress-dot-0'))).not.toBe(ACCENT_SOFT);
  });
});

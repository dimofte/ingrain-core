import React from 'react';
import { render } from '@testing-library/react-native';
import { TamaguiProvider, Text } from 'tamagui';
import tamaguiConfig from '../../../../../tamagui.config';
import { configureApp } from '@/configureApp';
import { LessonProgressHeader } from '../LessonProgressHeader';
import { LessonScreenContext } from '../LessonScreenContext';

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

  it('shows the host action with the screen on view, and nothing on repeated exercises', () => {
    const course = { id: 'c1', title: 'Course' };
    configureApp({
      course,
      slots: { LessonHeaderAction: ({ screen }) => <Text testID="action">{screen.screenId}</Text> },
    });
    const screen = { screenId: 's1', lessonId: 'l1', courseId: 'c1', screenOrder: 1 };
    const header = (value: typeof screen | null) => (
      <Provider>
        <LessonScreenContext.Provider value={value}>
          <LessonProgressHeader totalScreens={3} currentScreen={1} />
        </LessonScreenContext.Provider>
      </Provider>
    );
    const { getByTestId, queryByTestId, rerender } = render(header(screen));
    expect(getByTestId('action').props.children).toBe('s1');
    rerender(header(null));
    expect(queryByTestId('action')).toBeNull();
    configureApp({ course });
  });
});

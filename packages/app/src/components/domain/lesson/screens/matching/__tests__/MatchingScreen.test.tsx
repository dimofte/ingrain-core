import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../../../tamagui.config';
import { MatchingScreen } from '../MatchingScreen';

jest.mock('../../../LessonProgressHeader', () => {
  const { Stack } = jest.requireActual('tamagui');
  return {
    LessonProgressHeader: ({ liveResult }: { liveResult?: string }) => (
      <Stack testID={`live-result-${liveResult ?? 'none'}`} />
    ),
  };
});

const PAIRS = [
  { leftId: 'l1', leftText: 'one', rightId: 'r1', rightText: 'ONE' },
  { leftId: 'l2', leftText: 'two', rightId: 'r2', rightText: 'TWO' },
];

const Provider = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
);

function renderScreen(onComplete = jest.fn()) {
  const utils = render(
    <Provider>
      <MatchingScreen
        question="match these"
        pairs={PAIRS}
        totalScreens={1}
        currentScreen={0}
        onComplete={onComplete}
      />
    </Provider>
  );
  const stateOf = (id: string) =>
    (utils.getByTestId(`match-card-${id}`).props.accessibilityLabel as string)
      .split('. ')
      .pop() as string;
  const press = (id: string) => fireEvent.press(utils.getByTestId(`match-card-${id}`));
  return { ...utils, onComplete, stateOf, press };
}

describe('MatchingScreen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('matches a correct pair', () => {
    const { press, stateOf } = renderScreen();
    press('l1');
    expect(stateOf('l1')).toBe('Selected');
    press('r1');
    expect(stateOf('l1')).toBe('Matched');
    expect(stateOf('r1')).toBe('Matched');
  });

  // The regression that drove the reducer: two presses inside one batch used to
  // read the same empty selection and leave a card selected on each side.
  it('submits a pair even when both taps land in the same batch', () => {
    const { press, stateOf } = renderScreen();
    act(() => {
      press('l1');
      press('r1');
    });
    expect(stateOf('l1')).toBe('Matched');
    expect(stateOf('r1')).toBe('Matched');
  });

  it('flashes a wrong pair, locks input, then returns to rest', () => {
    const { press, stateOf } = renderScreen();
    press('l1');
    press('r2');
    expect(stateOf('l1')).toBe('Incorrect match');
    expect(stateOf('r2')).toBe('Incorrect match');

    // Locked while the flash runs.
    press('l2');
    expect(stateOf('l2')).toBe('Not selected');

    act(() => jest.advanceTimersByTime(1000));
    expect(stateOf('l1')).toBe('Not selected');
    expect(stateOf('r2')).toBe('Not selected');
  });

  it('keeps the selection within a column instead of submitting', () => {
    const { press, stateOf } = renderScreen();
    press('l1');
    press('l2');
    expect(stateOf('l1')).toBe('Not selected');
    expect(stateOf('l2')).toBe('Selected');
  });

  it('clears the selection when the selected card is tapped again', () => {
    const { press, stateOf } = renderScreen();
    press('l1');
    press('l1');
    expect(stateOf('l1')).toBe('Not selected');
  });

  it('reports correct after one mistake and incorrect after two', () => {
    const first = renderScreen();
    first.press('l1');
    first.press('r2');
    act(() => jest.advanceTimersByTime(1000));
    expect(first.queryByTestId('live-result-incorrect')).toBeNull();
    first.press('l1');
    first.press('r1');
    first.press('l2');
    first.press('r2');
    fireEvent.press(first.getByTestId('matching-continue-button'));
    expect(first.onComplete).toHaveBeenCalledWith(true);
    first.unmount();

    const second = renderScreen();
    second.press('l1');
    second.press('r2');
    act(() => jest.advanceTimersByTime(1000));
    second.press('l2');
    second.press('r1');
    act(() => jest.advanceTimersByTime(1000));
    // Shown live, on the mistake that costs the screen.
    expect(second.getByTestId('live-result-incorrect')).toBeTruthy();

    second.press('l1');
    second.press('r1');
    second.press('l2');
    second.press('r2');
    fireEvent.press(second.getByTestId('matching-continue-button'));
    expect(second.onComplete).toHaveBeenCalledWith(false);
  });

  // Asserted on the rendered button rather than through fireEvent: RNTL's
  // fireEvent.press walks up the composite tree and would find the screen's own
  // onComplete prop, so pressing a disabled button "works" under test.
  it('keeps Continue inert until every pair is solved', () => {
    const { press, getByTestId, onComplete } = renderScreen();
    const isInert = () => getByTestId('matching-continue-button').props.pointerEvents === 'none';

    expect(isInert()).toBe(true);

    press('l1');
    press('r1');
    expect(isInert()).toBe(true);

    press('l2');
    press('r2');
    expect(isInert()).toBe(false);

    fireEvent.press(getByTestId('matching-continue-button'));
    expect(onComplete).toHaveBeenCalledWith(true);
  });
});

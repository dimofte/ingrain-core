import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../../../tamagui.config';
import { MatchCard } from '../MatchCard';

const Provider = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
);

describe('MatchCard', () => {
  it('renders its text as markdown', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <MatchCard text="says **something**" side="left" state="idle" onPress={() => {}} />
      </Provider>
    );
    expect(getByText('something')).toBeTruthy();
    expect(queryByText('says **something**')).toBeNull();
  });

  it('presses when idle or selected', () => {
    const onPress = jest.fn();
    const { getByTestId, rerender } = render(
      <Provider>
        <MatchCard text="a" side="left" state="idle" onPress={onPress} testID="card" />
      </Provider>
    );
    fireEvent.press(getByTestId('card'));
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(
      <Provider>
        <MatchCard text="a" side="left" state="selected" onPress={onPress} testID="card" />
      </Provider>
    );
    fireEvent.press(getByTestId('card'));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  // Asserted on the rendered node rather than through fireEvent: RNTL's
  // fireEvent.press walks up the *composite* tree and would find MatchCard's own
  // onPress prop, so a press always "works" under test even when nothing is wired.
  it('wires no press handler when matched or flashing an error', () => {
    const onPress = jest.fn();
    const { getByTestId, rerender } = render(
      <Provider>
        <MatchCard text="a" side="left" state="idle" onPress={onPress} testID="card" />
      </Provider>
    );
    // Tamagui turns onPress into responder handlers, so that is what to look for.
    expect(typeof getByTestId('card').props.onResponderRelease).toBe('function');
    expect(getByTestId('card').props.accessibilityState).toEqual({ disabled: false });

    for (const state of ['matched', 'error'] as const) {
      rerender(
        <Provider>
          <MatchCard text="a" side="left" state={state} onPress={onPress} testID="card" />
        </Provider>
      );
      expect(getByTestId('card').props.onResponderRelease).toBeUndefined();
      expect(getByTestId('card').props.accessibilityState).toEqual({ disabled: true });
    }
  });

  it('announces its state for assistive tech and e2e', () => {
    const { getByLabelText, rerender } = render(
      <Provider>
        <MatchCard text="plain" side="right" state="idle" onPress={() => {}} />
      </Provider>
    );
    expect(getByLabelText('Match item: plain. Not selected')).toBeTruthy();

    rerender(
      <Provider>
        <MatchCard text="plain" side="right" state="matched" onPress={() => {}} />
      </Provider>
    );
    expect(getByLabelText('Match item: plain. Matched')).toBeTruthy();
  });

  it('reports the height of its text block, not of the stretched card', () => {
    const onTextLayout = jest.fn();
    const { getByTestId } = render(
      <Provider>
        <MatchCard
          text="a"
          side="left"
          state="idle"
          onPress={() => {}}
          onTextLayout={onTextLayout}
          testID="card"
        />
      </Provider>
    );
    fireEvent(getByTestId('card-text'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 100, height: 40 } },
    });
    expect(onTextLayout).toHaveBeenCalledWith(
      expect.objectContaining({
        nativeEvent: { layout: expect.objectContaining({ height: 40 }) },
      })
    );
  });
});

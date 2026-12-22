import React from 'react';
import { render } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../../../tamagui.config';
import { OrderingCard } from '../OrderingCard';

function Provider({ children }: { children: React.ReactNode }) {
  return <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>;
}

describe('OrderingCard', () => {
  it('renders its position numeral and markdown text', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <OrderingCard text="a **strong** step" position={3} state="idle" />
      </Provider>
    );
    expect(getByText('3')).toBeTruthy();
    expect(getByText('strong')).toBeTruthy();
    expect(queryByText('a **strong** step')).toBeNull();
  });

  it('hides the numeral while dragging (the slot carries it instead)', () => {
    const { queryByText } = render(
      <Provider>
        <OrderingCard text="step" position={2} state="dragging" />
      </Provider>
    );
    expect(queryByText('2')).toBeNull();
  });
});

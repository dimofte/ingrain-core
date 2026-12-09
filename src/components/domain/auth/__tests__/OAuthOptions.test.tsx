import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../tamagui.config';
import { OAuthOptions } from '../OAuthOptions';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const renderOptions = (props: Partial<React.ComponentProps<typeof OAuthOptions>> = {}) => {
  const onSelect = jest.fn(() => Promise.resolve());
  const utils = render(
    <TamaguiProvider config={tamaguiConfig}>
      <OAuthOptions providers={[]} loading={false} onSelect={onSelect} {...props} />
    </TamaguiProvider>
  );
  return { ...utils, onSelect };
};

describe('OAuthOptions', () => {
  it('renders nothing, not even the "or" divider, when the API offers no provider', () => {
    const { queryByTestId, queryByText } = renderOptions({ providers: [] });
    expect(queryByTestId('google-auth-button')).toBeNull();
    expect(queryByText('auth.unified.dividerOr')).toBeNull();
    expect(queryByText('auth.continueWithGoogle')).toBeNull();
  });

  it('shows the divider and a Google button that starts the Google flow', async () => {
    const { getByTestId, getByText, onSelect } = renderOptions({ providers: ['google'] });
    expect(getByText('auth.unified.dividerOr')).toBeTruthy();
    await act(async () => {
      fireEvent.press(getByTestId('google-auth-button'));
    });
    expect(onSelect).toHaveBeenCalledWith('google');
  });

  it('shows a spinner instead of the buttons while a flow is running', () => {
    const { queryByTestId } = renderOptions({ providers: ['google'], loading: true });
    expect(queryByTestId('google-auth-button')).toBeNull();
  });
});

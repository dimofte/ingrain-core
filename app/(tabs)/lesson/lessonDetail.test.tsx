import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { TamaguiProvider, Theme } from 'tamagui';
import tamaguiConfig from '@/tamagui.config';
import { useLocalSearchParams } from 'expo-router';
import LessonScreen from './[lessonId]';

// Mock expo-router
jest.mock('expo-router', () => {
  const React = jest.requireActual('react');
  return {
    useLocalSearchParams: jest.fn(),
    Link: ({ children, href, asChild, ...props }: any) => {
      // Simple mock Link that renders a button with test ID
      return React.createElement('button', {
        ...props,
        'data-testid': props['data-testid'] || 'link-mock',
        'data-href': href,
      }, children);
    },
  };
});

// Wrapper component with TamaguiProvider
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={tamaguiConfig}>
    <Theme name="light">
      {children}
    </Theme>
  </TamaguiProvider>
);

// Custom render that wraps with TamaguiProvider
const customRender = (ui: React.ReactElement) => {
  return render(<TestWrapper>{ui}</TestWrapper>);
};

describe('LessonScreen', () => {
  beforeEach(() => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ lessonId: 'test-lesson-123' });
  });

  it('renders container with correct test ID', () => {
    // This test will fail because component doesn't exist yet
    customRender(<LessonScreen />);
    const container = screen.getByTestId('lesson-screen');
    expect(container).toBeTruthy();
  });

  it('displays lesson ID', () => {
    customRender(<LessonScreen />);
    expect(screen.getByText(/ID: test-lesson-123/i)).toBeTruthy();
  });

  it('has an exit button with correct test ID', () => {
    customRender(<LessonScreen />);
    const exitButton = screen.getByTestId('exit-lesson-button');
    expect(exitButton).toBeTruthy();
  });
});
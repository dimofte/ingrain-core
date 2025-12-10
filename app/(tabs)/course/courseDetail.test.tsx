import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { TamaguiProvider, Theme } from 'tamagui';
import tamaguiConfig from '@/tamagui.config';
import { useLocalSearchParams } from 'expo-router';
import CourseDetailScreen from './[courseId]';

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

describe('CourseDetailScreen', () => {
  beforeEach(() => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ courseId: 'test-course-123' });
  });

  it('renders container with correct test ID', () => {
    customRender(<CourseDetailScreen />);
    const container = screen.getByTestId('course-detail-container');
    expect(container).toBeTruthy();
  });

  it('displays course ID', () => {
    customRender(<CourseDetailScreen />);
    expect(screen.getByText(/ID: test-course-123/i)).toBeTruthy();
  });

  it('has a back navigation button', () => {
    customRender(<CourseDetailScreen />);
    const backButton = screen.getByTestId('back-button');
    expect(backButton).toBeTruthy();
  });
});
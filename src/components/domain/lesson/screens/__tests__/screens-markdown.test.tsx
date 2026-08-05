import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../../../tamagui.config';
import { InformationScreen } from '../InformationScreen';
import { MCQScreen } from '../MCQScreen';
import { MultiSelectScreen } from '../MultiSelectScreen';
import { OrderingScreen } from '../ordering';
import { MatchingScreen } from '../matching';

// Stub the Supabase client. Constructing the real one at import time kicks off
// an async session load that does `await import('expo-secure-store')`, which
// jest's CJS VM can't execute (it surfaces as a stray async rejection in
// whichever test happens to be flushing microtasks). None of this is relevant
// to markdown rendering.
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

// The progress header pulls in the auth/profile stack; irrelevant here.
jest.mock('../../LessonProgressHeader', () => ({
  LessonProgressHeader: () => null,
}));

const Provider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={queryClient}>
      <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
    </QueryClientProvider>
  );
};

describe('lesson screens render markdown', () => {
  it('InformationScreen renders bold markdown in a paragraph', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <InformationScreen
          paragraphs={['This is **bold** copy.', 'second paragraph']}
          totalScreens={3}
          currentScreen={1}
          onContinue={() => {}}
        />
      </Provider>
    );
    expect(getByText('bold')).toBeTruthy();
    expect(queryByText('This is **bold** copy.')).toBeNull();
  });

  it('MCQScreen renders markdown in the question and options', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <MCQScreen
          question="Why is *this* the case?"
          options={[
            { id: 'a', text: 'because **reasons**', isCorrect: true },
            { id: 'b', text: 'plain option', isCorrect: false, feedback: 'nope' },
          ]}
          correctFeedback="You did **great**"
          totalScreens={3}
          currentScreen={1}
          onComplete={() => {}}
        />
      </Provider>
    );
    expect(getByText('this')).toBeTruthy();
    expect(getByText('reasons')).toBeTruthy();
    expect(queryByText('because **reasons**')).toBeNull();
  });

  it('MCQScreen renders markdown feedback after answering', () => {
    const { getByText, getByLabelText, queryByText } = render(
      <Provider>
        <MCQScreen
          question="pick one"
          options={[{ id: 'a', text: 'right', isCorrect: true }]}
          correctFeedback="You did **great**"
          totalScreens={3}
          currentScreen={1}
          onComplete={() => {}}
        />
      </Provider>
    );
    // data-testid doesn't map to testID under the native jest renderer, so drive
    // the interaction via accessibility labels.
    fireEvent.press(getByLabelText(/^Option: right/));
    fireEvent.press(getByLabelText('Check your answer'));
    expect(getByText('great')).toBeTruthy();
    expect(queryByText('You did **great**')).toBeNull();
  });

  it('MultiSelectScreen renders markdown in the question and options', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <MultiSelectScreen
          question="select the **correct** ones"
          options={[
            { id: 'a', text: 'has **bold** here', isCorrect: true },
            { id: 'b', text: 'plain', isCorrect: false },
          ]}
          correctFeedback="done"
          totalScreens={3}
          currentScreen={1}
          onComplete={() => {}}
        />
      </Provider>
    );
    expect(getByText('correct')).toBeTruthy();
    expect(getByText('bold')).toBeTruthy();
    expect(queryByText('has **bold** here')).toBeNull();
  });

  it('OrderingScreen renders markdown in a step card', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <OrderingScreen
          question="order these"
          phrases={[
            { id: 'p1', text: 'a **strong** phrase', correctOrder: 1 },
            { id: 'p2', text: 'second', correctOrder: 2 },
          ]}
          totalScreens={3}
          currentScreen={1}
          onComplete={() => {}}
        />
      </Provider>
    );
    expect(getByText('strong')).toBeTruthy();
    expect(queryByText('a **strong** phrase')).toBeNull();
    expect(getByText('Drag the steps into the right order')).toBeTruthy();
  });

  it('MatchingScreen renders markdown in the question and the cards', () => {
    const { getByText, queryByText } = render(
      <Provider>
        <MatchingScreen
          question="Match each **behavior** with its impact:"
          pairs={[
            { leftId: 'l1', leftText: 'says *nothing*', rightId: 'r1', rightText: 'distance' },
            { leftId: 'l2', leftText: 'asks a question', rightId: 'r2', rightText: '**trust**' },
          ]}
          totalScreens={1}
          currentScreen={0}
          onComplete={() => {}}
        />
      </Provider>
    );
    expect(getByText('behavior')).toBeTruthy();
    expect(getByText('nothing')).toBeTruthy();
    expect(getByText('trust')).toBeTruthy();
    expect(queryByText('says *nothing*')).toBeNull();
    expect(getByText('Tap an item, then tap its pair')).toBeTruthy();
  });
});

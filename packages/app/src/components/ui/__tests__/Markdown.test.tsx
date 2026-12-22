import React from 'react';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '../../../../tamagui.config';
import { Markdown } from '../Markdown';

const Provider = ({ children }: { children: React.ReactNode }) => (
  <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>
);

/** Flatten a (possibly nested/array) RN style prop into one object. */
function flatten(style: unknown): Record<string, unknown> {
  return (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;
}

/**
 * Bold resolves through the body font's `face` map: on native (Jest) Tamagui swaps
 * `fontWeight: 700` for the bundled `Inter_700Bold` family, as plain weights do not
 * select a weight file there.
 */
function expectBold(style: unknown) {
  expect(flatten(style).fontFamily).toBe('Inter_700Bold');
}

describe('Markdown', () => {
  describe('inline emphasis', () => {
    it('renders **bold** as text without the asterisks', () => {
      const { getByText, queryByText } = render(
        <Provider>
          <Markdown variant="inline">This is **bold** text</Markdown>
        </Provider>
      );
      expect(getByText('bold')).toBeTruthy();
      expect(queryByText('**bold**')).toBeNull();
    });

    it('applies a bold font weight to **bold** runs', () => {
      const { getByText } = render(
        <Provider>
          <Markdown variant="inline">a **strongword** b</Markdown>
        </Provider>
      );
      const node = getByText('strongword');
      expectBold(node.props.style);
    });

    it('renders *italic* as text without the asterisks and applies italic style', () => {
      const { getByText, queryByText } = render(
        <Provider>
          <Markdown variant="inline">an *emphasized* word</Markdown>
        </Provider>
      );
      const node = getByText('emphasized');
      expect(node).toBeTruthy();
      expect(queryByText('*emphasized*')).toBeNull();
      expect(flatten(node.props.style).fontStyle).toBe('italic');
    });

    it('renders mixed bold and italic in one string', () => {
      const { getByText, queryByText } = render(
        <Provider>
          <Markdown variant="inline">**bee** and *eye* together</Markdown>
        </Provider>
      );
      expect(getByText('bee')).toBeTruthy();
      expect(getByText('eye')).toBeTruthy();
      expect(queryByText('**bee**')).toBeNull();
    });

    it('passes base text style through to plain runs', () => {
      const { getByText } = render(
        <Provider>
          <Markdown variant="inline" color="$accentDark" fontSize={14}>
            plain run here
          </Markdown>
        </Provider>
      );
      const node = getByText(/plain run here/);
      const style = flatten(node.props.style);
      expect(style.fontSize).toBe(14);
    });
  });

  describe('block content', () => {
    it('renders an unordered list with a bullet per item', () => {
      const { getByText, getAllByText } = render(
        <Provider>
          <Markdown variant="block">{'- apple\n- banana\n- cherry'}</Markdown>
        </Provider>
      );
      expect(getByText('apple')).toBeTruthy();
      expect(getByText('banana')).toBeTruthy();
      expect(getByText('cherry')).toBeTruthy();
      expect(getAllByText('•')).toHaveLength(3);
    });

    it('renders an ordered list with numeric markers', () => {
      const { getByText } = render(
        <Provider>
          <Markdown variant="block">{'1. first\n2. second'}</Markdown>
        </Provider>
      );
      expect(getByText('first')).toBeTruthy();
      expect(getByText('second')).toBeTruthy();
      expect(getByText('1.')).toBeTruthy();
      expect(getByText('2.')).toBeTruthy();
    });

    it('renders a blockquote without the > marker', () => {
      const { getByText, queryByText } = render(
        <Provider>
          <Markdown variant="block">{'> a quoted line'}</Markdown>
        </Provider>
      );
      expect(getByText('a quoted line')).toBeTruthy();
      expect(queryByText('> a quoted line')).toBeNull();
    });

    it('renders bold inside a list item', () => {
      const { getByText } = render(
        <Provider>
          <Markdown variant="block">{'- has **emphasis** inside'}</Markdown>
        </Provider>
      );
      const node = getByText('emphasis');
      expectBold(node.props.style);
    });
  });

  describe('testID forwarding', () => {
    it('forwards testID onto a queryable element (inline)', () => {
      const { getByTestId } = render(
        <Provider>
          <Markdown variant="inline" testID="my-question">
            a **bold** question
          </Markdown>
        </Provider>
      );
      const node = getByTestId('my-question');
      expect(node).toBeTruthy();
      // and the markdown still renders inside it
      expect(node.props.children).toBeTruthy();
    });

    it('forwards testID onto a queryable element (block)', () => {
      const { getByTestId } = render(
        <Provider>
          <Markdown variant="block" testID="my-feedback">
            some **feedback**
          </Markdown>
        </Provider>
      );
      expect(getByTestId('my-feedback')).toBeTruthy();
    });
  });

  describe('robustness', () => {
    it('renders plain text with no markdown unchanged', () => {
      const { getByText } = render(
        <Provider>
          <Markdown variant="inline">just plain text</Markdown>
        </Provider>
      );
      expect(getByText('just plain text')).toBeTruthy();
    });

    it('renders an empty string without throwing', () => {
      expect(() =>
        render(
          <Provider>
            <Markdown variant="block">{''}</Markdown>
          </Provider>
        )
      ).not.toThrow();
    });
  });
});

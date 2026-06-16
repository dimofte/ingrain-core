import React, { type ReactNode } from 'react';
import { Linking } from 'react-native';
import { Text, XStack, YStack, type GetProps } from 'tamagui';
import { Renderer, useMarkdown } from 'react-native-marked';

type TextProps = GetProps<typeof Text>;

/**
 * Renders lesson markdown using Tamagui primitives so the output inherits the
 * app's theme tokens (fonts, colors, sizes) instead of a foreign StyleSheet.
 *
 * Two variants:
 *  - `inline` — emphasis runs only, no block spacing; a drop-in for a single
 *    `<Text>` inside flex rows (question stems, option labels, phrases, cells).
 *  - `block` — paragraphs / lists / blockquotes stacked with vertical spacing
 *    (info paragraphs, feedback).
 *
 * The seeded content is inline emphasis today (`**bold**`, `*italic*`) and is
 * expected to grow lists and blockquotes; both are handled here.
 */
export interface MarkdownProps extends TextProps {
  /** Raw markdown source. */
  children: string;
  variant?: 'inline' | 'block';
}

/**
 * A marked `Renderer` that emits Tamagui nodes carrying the supplied base text
 * style. Emphasis runs only add their delta (weight / italic) and inherit the
 * rest via nested `<Text>`, so they match the surrounding text exactly.
 */
class TamaguiRenderer extends Renderer {
  private base: TextProps;
  private k = 0;

  constructor(base: TextProps) {
    super();
    this.base = base;
  }

  private key(): string {
    return `md-${this.k++}`;
  }

  override text(children: string | ReactNode[], _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base}>
        {children}
      </Text>
    );
  }

  override paragraph(children: ReactNode[], _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base}>
        {children}
      </Text>
    );
  }

  override strong(children: string | ReactNode[], _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base} fontWeight="700">
        {children}
      </Text>
    );
  }

  override em(children: string | ReactNode[], _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base} fontStyle="italic">
        {children}
      </Text>
    );
  }

  override del(children: string | ReactNode[], _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base} textDecorationLine="line-through">
        {children}
      </Text>
    );
  }

  override codespan(text: string, _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base} fontFamily="$body" backgroundColor="$backgroundHover">
        {text}
      </Text>
    );
  }

  override link(
    children: string | ReactNode[],
    href: string,
    _styles?: unknown,
    _title?: string
  ): ReactNode {
    return (
      <Text
        key={this.key()}
        {...this.base}
        color="$primary"
        textDecorationLine="underline"
        onPress={() => {
          void Linking.openURL(href);
        }}>
        {children}
      </Text>
    );
  }

  override heading(text: string | ReactNode[], _styles?: unknown): ReactNode {
    return (
      <Text key={this.key()} {...this.base} fontWeight="600">
        {text}
      </Text>
    );
  }

  override blockquote(children: ReactNode[], _styles?: unknown): ReactNode {
    return (
      <YStack
        key={this.key()}
        borderLeftWidth={3}
        borderLeftColor="$border"
        paddingLeft="$3"
        gap="$2">
        {children}
      </YStack>
    );
  }

  override listItem(children: ReactNode[], _styles?: unknown): ReactNode {
    return <React.Fragment key={this.key()}>{children}</React.Fragment>;
  }

  override list(
    ordered: boolean,
    li: ReactNode[],
    _listStyle?: unknown,
    _textStyle?: unknown,
    startIndex = 1
  ): ReactNode {
    return (
      <YStack key={this.key()} gap="$1.5">
        {li.map((item, i) => (
          <XStack key={i} gap="$2" alignItems="flex-start">
            <Text {...this.base}>{ordered ? `${startIndex + i}.` : '•'}</Text>
            <YStack flex={1}>{item}</YStack>
          </XStack>
        ))}
      </YStack>
    );
  }
}

export function Markdown({
  children,
  variant = 'inline',
  testID,
  ...base
}: MarkdownProps): ReactNode {
  // Fresh renderer per render keeps its key counter deterministic for a given
  // source (stable keys across re-renders, pristine React output). Lesson
  // strings are short, so re-parsing per render is negligible.
  const renderer = new TamaguiRenderer(base);
  const elements = useMarkdown(children ?? '', { renderer });

  if (variant === 'inline') {
    // A `testID` must ride on a real element. Tamagui flattens a static
    // single-child wrapper (dropping its testid), so when a testID is given we
    // wrap in a `<Text>` (a text leaf, never flattened) — restoring the pattern
    // where the testid lived on the text element. Without one, stay a Fragment
    // so the runs flow inline inside their parent row.
    return testID ? (
      <Text testID={testID} {...base}>
        {elements}
      </Text>
    ) : (
      <>{elements}</>
    );
  }
  return (
    <YStack testID={testID} gap="$3">
      {elements}
    </YStack>
  );
}

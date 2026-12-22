import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { styled, Stack, StackProps } from 'tamagui';

/**
 * LoadingSkeleton - Standard loading component per architecture docs.
 * Use for initial data fetching to match content shape.
 */
export const LoadingSkeleton = styled(Stack, {
  backgroundColor: '$surface',
  borderRadius: '$2',

  variants: {
    size: {
      sm: {
        height: 20,
        width: 100,
      },
      md: {
        height: 40,
        width: 200,
      },
      lg: {
        height: 60,
        width: '100%',
      },
      card: {
        height: 120,
        width: '100%',
      },
    },
  } as const,

  defaultVariants: {
    size: 'md',
  },
});

interface AnimatedSkeletonProps extends StackProps {
  size?: 'sm' | 'md' | 'lg' | 'card';
}

export function AnimatedSkeleton({ size = 'md' }: AnimatedSkeletonProps) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  const sizeStyles = {
    sm: { height: 20, width: 100 },
    md: { height: 40, width: 200 },
    lg: { height: 60, width: '100%' as const },
    card: { height: 120, width: '100%' as const },
  };

  return <Animated.View style={[styles.skeleton, sizeStyles[size], { opacity }]} />;
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: '#0F3460',
    borderRadius: 8,
  },
});

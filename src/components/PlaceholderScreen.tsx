import { StyleSheet, Text } from 'react-native';
import { type Href, Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, FontSize, Space } from '@/src/theme';

type PlaceholderScreenProps = {
  children: string;
  href?: Href;
  dismissTo?: boolean;
  onRetry?: () => void;
  retryLabel?: string;
};

export function PlaceholderScreen({
  children,
  href,
  dismissTo,
  onRetry,
  retryLabel = 'Try again',
}: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.screen}>
      {href ? (
        <Link href={href} dismissTo={dismissTo} style={styles.link}>
          {children}
        </Link>
      ) : (
        <Text style={styles.text}>{children}</Text>
      )}
      {onRetry ? (
        <Text accessibilityRole="button" onPress={onRetry} style={styles.link}>
          {retryLabel}
        </Text>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  text: { color: Colors.text, fontSize: FontSize.md },
  link: { color: Colors.primary, fontSize: FontSize.md, padding: Space.x4, textDecorationLine: 'underline' },
});

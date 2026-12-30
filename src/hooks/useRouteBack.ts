import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

type RouteBackOptions = {
  /** A source parameter means the page was opened from an in-app route stack. */
  hasSource: boolean;
  fallback: string;
};

/** Keeps Android's system back key aligned with the explicit deep-link fallback. */
export function useRouteBack({ hasSource, fallback }: RouteBackOptions): () => void {
  const replaceWithFallback = useCallback(() => {
    router.replace(fallback as never);
  }, [fallback]);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android' || hasSource) return undefined;

      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        replaceWithFallback();
        return true;
      });
      return () => subscription.remove();
    }, [hasSource, replaceWithFallback]),
  );

  return replaceWithFallback;
}

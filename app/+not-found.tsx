import { PlaceholderScreen } from '@/src/components/PlaceholderScreen';
import { getCurrentLanguage, translate } from '@/src/i18n';

export default function NotFoundScreen() {
  return (
    <PlaceholderScreen href="/" dismissTo>
      {translate(getCurrentLanguage(), 'error.pageNotFound')}
    </PlaceholderScreen>
  );
}

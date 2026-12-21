'use client';

import { useDevice } from '@/hooks/useDevice';
import { WebLayout } from '@/components/web/WebLayout';
import { MobileLayout } from '@/components/mobile/MobileLayout';

export function LayoutSwitcher({ children }: { children: React.ReactNode }) {
  const { isMounted, isMobile } = useDevice();

  // Во время SSR и до гидратации рендерим нейтральный контент
  if (!isMounted) {
    return <>{children}</>;
  }

  if (isMobile) {
    return <MobileLayout>{children}</MobileLayout>;
  }

  return <WebLayout>{children}</WebLayout>;
}

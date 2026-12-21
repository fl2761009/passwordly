'use client';

import { useEffect, useState } from 'react';

export interface DeviceInfo {
  isMobile: boolean;
  isNative: boolean;
  isMounted: boolean; // false на сервере, true после гидратации
}

const MOBILE_BREAKPOINT = 768;

let mediaQuery: MediaQueryList | null = null;

export function useDevice(): DeviceInfo {
  const [device, setDevice] = useState<DeviceInfo>({
    isMobile: false,
    isNative: false,
    isMounted: false,
  });

  useEffect(() => {
    // Определяем, что гидратация прошла
    setDevice((prev) => ({ ...prev, isMounted: true }));

    // Проверяем, что мы в браузере
    if (typeof window === 'undefined') return;

    // Инициализируем media query
    if (!mediaQuery) {
      mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    }

    // Проверяем, что мы в нативной обертке Capacitor
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Capacitor = (window as any).Capacitor;
    const isNative =
      typeof Capacitor?.isNativePlatform === 'function'
        ? Capacitor.isNativePlatform()
        : false;

    const isMobile = isNative ? true : mediaQuery.matches;

    setDevice({ isMobile, isNative, isMounted: true });
  }, []);

  return device;
}

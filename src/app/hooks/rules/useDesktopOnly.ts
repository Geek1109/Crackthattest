'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { enabledRules } from './rules.config';

export const useDesktopOnly = () => {
  const router = useRouter();
  const enabled = enabledRules.enforceDesktopOnly;

  useEffect(() => {
    if (!enabled) return;
    const userAgent = typeof window !== 'undefined' ? navigator.userAgent : '';
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);

    if (isMobile) {
      router.replace('/device-not-supported');
    }
  }, [router, enabled]);
};

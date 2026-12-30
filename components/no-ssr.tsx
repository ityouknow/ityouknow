'use client';

import dynamic from 'next/dynamic';

export const NoSSR = dynamic(() => Promise.resolve(() => null), { ssr: false });

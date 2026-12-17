// juliobsz/skills (MIT, Copyright (c) 2026 Julio). See LICENSE-juliobsz in this folder. (from awwwards/references/nextjs.md)
'use client';
import { Engine } from '@/engine/next';
import { setupMotion } from '@/motion/setup';

export function Motion() {
  return <Engine setup={setupMotion} />;
}

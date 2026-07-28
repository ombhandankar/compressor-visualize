import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

interface ProtagonistPanelProps {
  children: ReactNode;
  label: string;
}

export function ProtagonistPanel({ children, label }: ProtagonistPanelProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      className="protagonist-panel"
      layout={!reduceMotion}
      aria-label={label}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeInOut' }}
    >
      <div className="protagonist-inner">{children}</div>
    </motion.section>
  );
}

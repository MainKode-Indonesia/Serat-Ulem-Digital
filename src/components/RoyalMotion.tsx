import React from 'react';
import { motion } from 'motion/react';

export const ROYAL_EASE = [0.22, 1, 0.36, 1] as const;

interface RoyalRevealProps {
  children: React.ReactNode;
  delay?: number;
  yOffset?: number;
  className?: string;
}

export const RoyalReveal: React.FC<RoyalRevealProps> = ({
  children,
  delay = 0,
  yOffset = 22,
  className = '',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.8,
        delay,
        ease: ROYAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface RoyalFloatProps {
  children: React.ReactNode;
  className?: string;
}

export const RoyalFloat: React.FC<RoyalFloatProps> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div
      animate={{ y: [0, -4, 0] }}
      transition={{
        duration: 5.5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

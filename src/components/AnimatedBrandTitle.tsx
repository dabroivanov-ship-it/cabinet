import { motion } from 'framer-motion';

import { cn } from '../lib/utils';

type AnimatedBrandTitleProps = {
  title: string;
  variant?: 'splash' | 'hero';
  ready?: boolean;
  className?: string;
};

export default function AnimatedBrandTitle({
  title,
  variant = 'hero',
  ready = true,
  className,
}: AnimatedBrandTitleProps) {
  const Tag = variant === 'hero' ? motion.h1 : motion.p;

  return (
    <Tag
      className={cn(
        'brand-title',
        variant === 'splash' ? 'brand-title--splash' : 'brand-title--hero',
        className,
      )}
      initial={{ opacity: 0, y: variant === 'splash' ? 8 : 14, scale: 0.96 }}
      animate={
        ready
          ? { opacity: 1, y: 0, scale: 1 }
          : { opacity: 0, y: variant === 'splash' ? 8 : 14, scale: 0.96 }
      }
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      aria-label={title}
    >
      <span className="brand-title__glow" aria-hidden />
      <span className="brand-title__text">
        {title.split('').map((char, index) => (
          <motion.span
            key={`${char}-${index}`}
            className="brand-title__char"
            initial={{ opacity: 0, y: 10 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{
              duration: 0.45,
              ease: [0.22, 1, 0.36, 1],
              delay: ready ? index * 0.035 : 0,
            }}
          >
            {char === ' ' ? '\u00A0' : char}
          </motion.span>
        ))}
      </span>
    </Tag>
  );
}

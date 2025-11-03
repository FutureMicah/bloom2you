import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function CustomCursor() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [cursorVariant, setCursorVariant] = useState('default');
  const [trail, setTrail] = useState<Array<{ x: number; y: number; id: number }>>([]);

  useEffect(() => {
    let trailId = 0;
    
    const mouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
      
      // Add quantum trail particle
      setTrail(prev => {
        const newTrail = [...prev, { x: e.clientX, y: e.clientY, id: trailId++ }];
        return newTrail.slice(-8); // Keep last 8 particles
      });
    };

    const mouseEnter = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'BUTTON' || target.tagName === 'A' || target.closest('button') || target.closest('a')) {
        setCursorVariant('hover');
      }
    };

    const mouseLeave = () => {
      setCursorVariant('default');
    };

    window.addEventListener('mousemove', mouseMove);
    document.addEventListener('mouseenter', mouseEnter, true);
    document.addEventListener('mouseleave', mouseLeave, true);

    return () => {
      window.removeEventListener('mousemove', mouseMove);
      document.removeEventListener('mouseenter', mouseEnter, true);
      document.removeEventListener('mouseleave', mouseLeave, true);
    };
  }, []);

  return (
    <>
      {/* Main cursor */}
      <motion.div
        className="fixed top-0 left-0 w-6 h-6 pointer-events-none z-[9999] mix-blend-difference"
        animate={{
          x: mousePosition.x - 12,
          y: mousePosition.y - 12,
          scale: cursorVariant === 'hover' ? 1.5 : 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 28,
          mass: 0.5,
        }}
      >
        <div className="w-full h-full rounded-full border-2 border-primary" 
             style={{ boxShadow: '0 0 20px hsl(var(--primary) / 0.6)' }} />
      </motion.div>

      {/* Outer halo */}
      <motion.div
        className="fixed top-0 left-0 w-12 h-12 pointer-events-none z-[9998] mix-blend-screen"
        animate={{
          x: mousePosition.x - 24,
          y: mousePosition.y - 24,
        }}
        transition={{
          type: 'spring',
          stiffness: 150,
          damping: 20,
        }}
      >
        <div className="w-full h-full rounded-full border border-primary/30" 
             style={{ boxShadow: '0 0 30px hsl(var(--primary) / 0.3)' }} />
      </motion.div>

      {/* Quantum trail particles */}
      {trail.map((particle, index) => (
        <motion.div
          key={particle.id}
          className="fixed top-0 left-0 w-2 h-2 pointer-events-none z-[9997] rounded-full"
          style={{
            background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-variant)))',
            opacity: 0.6 - (index * 0.08),
          }}
          initial={{
            x: particle.x - 4,
            y: particle.y - 4,
            scale: 1,
          }}
          animate={{
            scale: 0,
            opacity: 0,
          }}
          transition={{
            duration: 0.6,
            ease: 'easeOut',
          }}
        />
      ))}
    </>
  );
}

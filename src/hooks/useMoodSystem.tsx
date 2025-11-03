import { create } from 'zustand';

type MoodState = 'calm' | 'profit' | 'loss' | 'achievement';

interface MoodStore {
  mood: MoodState;
  setMood: (mood: MoodState) => void;
  triggerProfit: () => void;
  triggerLoss: () => void;
  triggerAchievement: () => void;
  resetToCalm: () => void;
}

export const useMoodSystem = create<MoodStore>((set) => ({
  mood: 'calm',
  setMood: (mood) => set({ mood }),
  triggerProfit: () => {
    set({ mood: 'profit' });
    setTimeout(() => set({ mood: 'calm' }), 3000);
  },
  triggerLoss: () => {
    set({ mood: 'loss' });
    setTimeout(() => set({ mood: 'calm' }), 3000);
  },
  triggerAchievement: () => {
    set({ mood: 'achievement' });
    setTimeout(() => set({ mood: 'calm' }), 5000);
  },
  resetToCalm: () => set({ mood: 'calm' }),
}));

export function useMoodBackground(mood: MoodState) {
  const backgrounds = {
    calm: 'hsl(var(--bg-0))',
    profit: 'linear-gradient(135deg, hsl(220 25% 3%), hsl(151 64% 8%))',
    loss: 'linear-gradient(135deg, hsl(220 25% 3%), hsl(0 82% 8%))',
    achievement: 'linear-gradient(135deg, hsl(220 25% 3%), hsl(45 93% 12%))',
  };
  
  return backgrounds[mood];
}

export function useMoodGlow(mood: MoodState) {
  const glows = {
    calm: '0 0 40px hsl(var(--primary) / 0.1)',
    profit: '0 0 60px hsl(var(--success) / 0.3)',
    loss: '0 0 60px hsl(var(--danger) / 0.3)',
    achievement: '0 0 80px hsl(var(--premium-gold) / 0.4)',
  };
  
  return glows[mood];
}

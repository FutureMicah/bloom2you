import { useEffect, useState } from 'react';

type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export function useTimeOfDay() {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('night');

  useEffect(() => {
    const updateTimeOfDay = () => {
      const hour = new Date().getHours();
      
      if (hour >= 5 && hour < 12) {
        setTimeOfDay('morning');
      } else if (hour >= 12 && hour < 17) {
        setTimeOfDay('afternoon');
      } else if (hour >= 17 && hour < 21) {
        setTimeOfDay('evening');
      } else {
        setTimeOfDay('night');
      }
    };

    updateTimeOfDay();
    const interval = setInterval(updateTimeOfDay, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  return timeOfDay;
}

export function getTimeBasedAmbient(timeOfDay: TimeOfDay) {
  const ambients = {
    morning: 'radial-gradient(ellipse at top, hsl(200 100% 64% / 0.03), transparent 60%)',
    afternoon: 'radial-gradient(ellipse at center, hsl(180 50% 50% / 0.02), transparent 60%)',
    evening: 'radial-gradient(ellipse at bottom, hsl(263 100% 64% / 0.04), transparent 60%)',
    night: 'radial-gradient(ellipse at center, hsl(263 100% 64% / 0.05), transparent 70%)',
  };
  
  return ambients[timeOfDay];
}

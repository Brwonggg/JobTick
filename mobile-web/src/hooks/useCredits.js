import { useEffect, useState } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

const currentHour = () => Math.floor(Date.now() / 3_600_000);

/** Today's AI credits: { left, limit, unlimited, notice }. Undefined while loading, null when signed out. */
export function useCredits() {
  const [hour, setHour] = useState(currentHour);
  useEffect(() => {
    const timer = setInterval(() => setHour(currentHour()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return useQuery(api.usage.getStatus, { hour });
}

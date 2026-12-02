// src/pages/Home.tsx
// "/": the landing page, an archive of cases (landing brief; src/features/landing).
// A music page: the app's music starts with the first gesture (src/lib/sound).
import Landing from '@/features/landing/Landing';
import { useMusic } from '@/lib/sound';

export default function Home() {
  useMusic();
  return <Landing />;
}

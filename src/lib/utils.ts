/**
 * Simulează o latență reală de rețea (ex: 800ms) înainte de afișarea datelor mock,
 * pentru testarea scheletelor de încărcare (Skeleton Loaders) până la integrarea API-ului Go.
 */
export function simulateNetworkDelay(ms = 800): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/**
 * Combină condiționat clase CSS Tailwind.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

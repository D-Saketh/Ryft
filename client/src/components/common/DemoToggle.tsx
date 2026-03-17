import { useDemoStore } from '@/store/demoStore';

export const DemoToggle = () => {
  if (!import.meta.env.DEV) return null;

  const { isDemoMode, toggleDemo } = useDemoStore();

  return (
    <button
      onClick={toggleDemo}
      className={`fixed bottom-4 right-4 z-50 px-3 py-1.5 rounded-full text-xs font-medium shadow-lg border transition-colors ${
        isDemoMode
          ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800'
          : 'bg-muted text-muted-foreground border-border'
      }`}
    >
      Demo: {isDemoMode ? 'ON' : 'OFF'}
    </button>
  );
};

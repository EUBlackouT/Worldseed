// Injected by electron/preload.cjs when running in the desktop wrapper.
interface Window {
  steamBridge?: {
    unlockAchievement(id: string): void;
    isAvailable(): Promise<boolean>;
  };
}

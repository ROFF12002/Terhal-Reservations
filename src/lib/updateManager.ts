type UpdateStatus =
  | { type: 'idle' }
  | { type: 'checking' }
  | { type: 'available'; info: { version: string } }
  | { type: 'not-available' }
  | { type: 'downloading'; progress: { percent: number; bytesPerSecond: number; transferred: number; total: number } }
  | { type: 'downloaded'; version: string }
  | { type: 'error'; message: string }
  | { type: 'installing' };

type UpdateListener = (status: UpdateStatus) => void;

class UpdateManager {
  private listeners: Set<UpdateListener> = new Set();
  private ipcRenderer: any = null;

  constructor() {
    const isElectron = typeof window !== 'undefined' && 'require' in window && (window as any).require;
    if (isElectron) {
      try {
        this.ipcRenderer = (window as any).require('electron').ipcRenderer;
        this.ipcRenderer.on('update:available', (_e: any, info: any) => this.notify({ type: 'available', info }));
        this.ipcRenderer.on('update:not-available', () => this.notify({ type: 'not-available' }));
        this.ipcRenderer.on('update:download-progress', (_e: any, p: any) => this.notify({ type: 'downloading', progress: p }));
        this.ipcRenderer.on('update:downloaded', (_e: any, i: any) => this.notify({ type: 'downloaded', version: i.version }));
        this.ipcRenderer.on('update:error', (_e: any, err: any) => this.notify({ type: 'error', message: err.message }));
      } catch (e) {
        console.warn('IPC not available');
      }
    }
  }

  subscribe(listener: UpdateListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(status: UpdateStatus) {
    this.listeners.forEach(fn => fn(status));
  }

  async checkForUpdates() {
    if (!this.ipcRenderer) return;
    this.notify({ type: 'checking' });
    try {
      const result = await this.ipcRenderer.invoke('update:check');
      if (result && !result.success) {
        this.notify({ type: 'error', message: result.error || 'Failed to check for updates' });
      }
      return result;
    } catch (err: any) {
      this.notify({ type: 'error', message: err.message });
      return { success: false, error: err.message };
    }
  }

  async downloadUpdate() {
    if (!this.ipcRenderer) return;
    try {
      const result = await this.ipcRenderer.invoke('update:download');
      if (result && !result.success) {
        this.notify({ type: 'error', message: result.error || 'Failed to download update' });
      }
      return result;
    } catch (err: any) {
      this.notify({ type: 'error', message: err.message });
      return { success: false, error: err.message };
    }
  }

  async installUpdate() {
    if (!this.ipcRenderer) return;
    this.notify({ type: 'installing' });
    try {
      const result = await this.ipcRenderer.invoke('update:install');
      if (result && !result.success) {
        this.notify({ type: 'error', message: result.error || 'Failed to install update' });
      }
      return result;
    } catch (err: any) {
      this.notify({ type: 'error', message: err.message });
      return { success: false, error: err.message };
    }
  }

  get isElectron() {
    return !!this.ipcRenderer;
  }
}

export const updateManager = new UpdateManager();
export type { UpdateStatus };

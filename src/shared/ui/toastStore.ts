import { create } from 'zustand';

export type Tone = 'success' | 'info' | 'error';

export interface Toast {
  id: number;
  tone: Tone;
  message: string;
  action?: { label: string; run: () => void };
}

interface ToastStore {
  toasts: Toast[];
  push: (toast: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let counter = 0;

export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  push: (toast) => {
    const id = ++counter;
    set({ toasts: [...get().toasts.slice(-2), { ...toast, id }] });
    window.setTimeout(() => get().dismiss(id), toast.action ? 7000 : 4000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = {
  success: (message: string, action?: Toast['action']) =>
    useToasts.getState().push({ tone: 'success', message, action }),
  info: (message: string, action?: Toast['action']) =>
    useToasts.getState().push({ tone: 'info', message, action }),
  error: (message: string) => useToasts.getState().push({ tone: 'error', message }),
};

/**
 * Eigene Dialoge und Toasts statt Alert.alert. Ein kleiner globaler Speicher, den DialogHost und
 * ToastHost im Root-Layout anzeigen. So lässt sich beides von überall aufrufen, auch aus Hooks.
 */

export type DialogButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void | Promise<void>;
};

export type DialogRequest = { id: number; title: string; message?: string; buttons: DialogButton[] };

export type ToastKind = 'success' | 'error' | 'info' | 'deleted';
export type ToastRequest = { id: number; message: string; kind: ToastKind };

type Listener = () => void;

let nextId = 1;
let dialogQueue: DialogRequest[] = [];
let currentToast: ToastRequest | null = null;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

export function subscribeFeedback(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getDialog = (): DialogRequest | null => dialogQueue[0] ?? null;
export const getToast = (): ToastRequest | null => currentToast;

/** Gleiche Signatur wie Alert.alert. Ohne Buttons gibt es ein einzelnes "OK". */
export function dialog(title: string, message?: string, buttons?: DialogButton[]): void {
  const list = buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }];
  dialogQueue = [...dialogQueue, { id: nextId++, title, message, buttons: list }];
  emit();
}

/** Schließt den obersten Dialog. Wird vom DialogHost nach der Ausblend-Animation aufgerufen. */
export function closeDialog(id: number): void {
  dialogQueue = dialogQueue.filter((d) => d.id !== id);
  emit();
}

function show(message: string, kind: ToastKind) {
  currentToast = { id: nextId++, message, kind };
  emit();
}

export const toast = {
  success: (message: string) => show(message, 'success'),
  error: (message: string) => show(message, 'error'),
  info: (message: string) => show(message, 'info'),
  /** Rot mit Papierkorb, für Löschen und Entfernen. */
  deleted: (message: string) => show(message, 'deleted'),
};

export function hideToast(id: number): void {
  if (currentToast?.id !== id) return;
  currentToast = null;
  emit();
}

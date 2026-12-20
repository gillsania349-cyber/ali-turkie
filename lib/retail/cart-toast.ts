type ToastListener = (message: string) => void;

const listeners = new Set<ToastListener>();

export function showCartToast(message: string) {
  listeners.forEach((fn) => fn(message));
}

export function subscribeCartToast(fn: ToastListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

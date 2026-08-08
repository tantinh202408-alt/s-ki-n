type Listener = (data: any) => void;

class RealtimeEventEmitter {
  private listeners: Set<Listener> = new Set();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(data: any): void {
    for (const listener of this.listeners) {
      try {
        listener(data);
      } catch (err) {
        console.error("Error broadcasting SSE event:", err);
      }
    }
  }

  get listenerCount(): number {
    return this.listeners.size;
  }
}

// Global event bus singleton across Next.js API instances
const globalForEvents = globalThis as unknown as {
  sseEmitter: RealtimeEventEmitter | undefined;
};

export const sseEmitter = globalForEvents.sseEmitter || new RealtimeEventEmitter();

if (process.env.NODE_ENV !== "production") {
  globalForEvents.sseEmitter = sseEmitter;
}

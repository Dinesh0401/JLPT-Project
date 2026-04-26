export type ServerMessage =
  | { type: 'asr_partial'; text: string; reading: string }
  | { type: 'asr_final'; text: string; reading: string }
  | { type: 'intent'; intent: string; confidence: number }
  | {
      type: 'llm_final';
      jp: string;
      reading: string;
      tanglish: string;
      correction: string | null;
    }
  | {
      type: 'phoneme_frames';
      frames: { phoneme: string; t_start_ms: number; t_end_ms: number }[];
    }
  | { type: 'turn_done'; latency_ms: number }
  | { type: 'error'; code: string; message: string };

export interface AgentSocketEvents {
  onMessage?: (msg: ServerMessage) => void;
  onAudio?: (pcm: ArrayBuffer) => void;
  onOpen?: () => void;
  onClose?: (ev: CloseEvent) => void;
  onError?: (err: Event) => void;
}

export class AgentSocket {
  private ws: WebSocket | null = null;
  private readonly url: string;
  private readonly token: string;
  private readonly handlers: AgentSocketEvents;
  private retry = 0;
  private closedByUser = false;

  constructor(url: string, token: string, handlers: AgentSocketEvents = {}) {
    this.url = url;
    this.token = token;
    this.handlers = handlers;
  }

  connect() {
    this.closedByUser = false;
    const full = `${this.url}?token=${encodeURIComponent(this.token)}`;
    this.ws = new WebSocket(full);
    this.ws.binaryType = 'arraybuffer';
    this.ws.onopen = () => {
      this.retry = 0;
      this.handlers.onOpen?.();
    };
    this.ws.onmessage = (ev) => {
      if (typeof ev.data === 'string') {
        try {
          const msg = JSON.parse(ev.data) as ServerMessage;
          this.handlers.onMessage?.(msg);
        } catch (e) {
          console.warn('[agentSocket] bad json', e);
        }
      } else {
        this.handlers.onAudio?.(ev.data as ArrayBuffer);
      }
    };
    this.ws.onerror = (e) => this.handlers.onError?.(e);
    this.ws.onclose = (ev) => {
      this.handlers.onClose?.(ev as unknown as CloseEvent);
      if (!this.closedByUser && this.retry < 5) {
        const delay = Math.min(1000 * 2 ** this.retry, 10_000);
        this.retry += 1;
        setTimeout(() => this.connect(), delay);
      }
    };
  }

  sendJson(obj: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  sendAudio(pcm: ArrayBuffer | Uint8Array) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(pcm as ArrayBuffer);
    }
  }

  close() {
    this.closedByUser = true;
    this.ws?.close();
    this.ws = null;
  }
}

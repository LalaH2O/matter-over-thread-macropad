const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

export class SerialConnection {
  constructor({ onData, onStateChange, onError }) {
    this.onData = onData;
    this.onStateChange = onStateChange;
    this.onError = onError;
    this.port = null;
    this.reader = null;
    this.writer = null;
    this.readLoopPromise = null;
    this.closing = false;
  }

  get connected() {
    return this.port !== null && this.writer !== null;
  }

  async connect() {
    if (!("serial" in navigator)) {
      throw new Error("Web Serial is not supported in this browser. Use Chrome or Edge on a secure page.");
    }

    this.port = await navigator.serial.requestPort();
    try {
      await this.port.open({ baudRate: 115200 });
      this.reader = this.port.readable.getReader();
      this.writer = this.port.writable.getWriter();
      this.closing = false;
      this.onStateChange(true);
      this.readLoopPromise = this.readLoop();
    } catch (error) {
      this.port = null;
      throw error;
    }
  }

  async send(command) {
    if (!this.connected) {
      throw new Error("Connect to a device before sending a serial command.");
    }

    await this.writer.write(textEncoder.encode(command));
  }

  async disconnect() {
    if (!this.port) {
      return;
    }

    this.closing = true;
    const port = this.port;
    try {
      if (this.reader) {
        await this.reader.cancel();
      }
      if (this.readLoopPromise) {
        await this.readLoopPromise;
      }
      if (this.writer) {
        this.writer.releaseLock();
      }
      await port.close();
    } finally {
      this.reader = null;
      this.writer = null;
      this.readLoopPromise = null;
      this.port = null;
      this.onStateChange(false);
    }
  }

  async readLoop() {
    const reader = this.reader;
    try {
      while (reader) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          this.onData(textDecoder.decode(value, { stream: true }));
        }
      }
    } catch (error) {
      if (!this.closing) {
        this.onError(error);
      }
    } finally {
      if (reader) {
        reader.releaseLock();
      }
      if (!this.closing) {
        const port = this.port;
        this.port = null;
        this.reader = null;
        if (this.writer) {
          this.writer.releaseLock();
          this.writer = null;
        }
        try {
          await port?.close();
        } catch (error) {
          this.onError(error);
        }
        this.onStateChange(false);
      }
    }
  }
}

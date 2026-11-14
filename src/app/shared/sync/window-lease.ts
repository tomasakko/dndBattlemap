import { ChannelFactory, ChannelLike, browserChannel } from './sync-channel';

interface Claim {
  readonly at: number;
  readonly id: string;
}

type LeaseMessage = { readonly kind: 'claim'; readonly at: number; readonly id: string } | { readonly kind: 'release' };

/** Later claims win; two claims made in the same millisecond are settled by id, so exactly one window wins. */
function isNewer(a: Claim, b: Claim): boolean {
  return a.at > b.at || (a.at === b.at && a.id > b.id);
}

/**
 * Picks one window out of several of the same kind (e.g. DM windows): the one used last.
 * A window claims the lease when it is used, and a claim tells the other windows to let go.
 * If two claims cross on the way, both windows settle on the newer one.
 */
export class WindowLease {
  private mine: Claim | null = null;
  private readonly channel: ChannelLike | null;
  private readonly changeListeners = new Set<(held: boolean) => void>();
  private readonly releaseListeners = new Set<() => void>();

  constructor(
    name: string,
    private readonly id: string,
    factory: ChannelFactory = browserChannel,
    private readonly now: () => number = () => Date.now(),
  ) {
    this.channel = factory(name);
    if (this.channel) {
      this.channel.onmessage = (event) => this.receive(event.data);
    }
  }

  get held(): boolean {
    return this.mine !== null;
  }

  /** Called with the new value whenever this window gains or loses the lease. */
  onChange(listener: (held: boolean) => void): void {
    this.changeListeners.add(listener);
  }

  /** Called when the window holding the lease lets go of it (e.g. it is closing), so another can take over. */
  onReleasedElsewhere(listener: () => void): void {
    this.releaseListeners.add(listener);
  }

  claim(): void {
    const claim = { at: this.now(), id: this.id };
    const wasHeld = this.held;
    this.mine = claim;
    this.channel?.postMessage({ kind: 'claim', ...claim } satisfies LeaseMessage);
    if (!wasHeld) {
      this.changeListeners.forEach((listener) => listener(true));
    }
  }

  release(): void {
    if (!this.held) {
      return;
    }
    this.drop();
    this.channel?.postMessage({ kind: 'release' } satisfies LeaseMessage);
  }

  close(): void {
    this.channel?.close();
  }

  private receive(data: unknown): void {
    const message = data as Partial<{ kind: string; at: unknown; id: unknown }> | null;
    if (!message || typeof message !== 'object') {
      return;
    }
    if (message.kind === 'claim' && typeof message.at === 'number' && typeof message.id === 'string') {
      if (!this.mine) {
        return;
      }
      if (isNewer({ at: message.at, id: message.id }, this.mine)) {
        this.drop();
      } else {
        // Our claim wins: repeat it, so the window that just claimed lets go too.
        this.channel?.postMessage({ kind: 'claim', ...this.mine } satisfies LeaseMessage);
      }
    } else if (message.kind === 'release') {
      this.releaseListeners.forEach((listener) => listener());
    }
  }

  private drop(): void {
    this.mine = null;
    this.changeListeners.forEach((listener) => listener(false));
  }
}

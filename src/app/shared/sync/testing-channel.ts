import type { ChannelFactory, ChannelLike } from './sync-channel';

/** In-memory BroadcastChannel: delivers to every other channel with the same name, synchronously. */
export function bus(): ChannelFactory {
  const channels: { name: string; channel: ChannelLike }[] = [];
  return (name) => {
    const channel: ChannelLike = {
      onmessage: null,
      postMessage: (message) => {
        for (const other of channels) {
          if (other.name === name && other.channel !== channel) {
            other.channel.onmessage?.({ data: structuredClone(message) });
          }
        }
      },
      close: () => {
        const index = channels.findIndex((c) => c.channel === channel);
        if (index >= 0) channels.splice(index, 1);
      },
    };
    channels.push({ name, channel });
    return channel;
  };
}

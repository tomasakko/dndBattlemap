import { bus } from './testing-channel';
import { SyncHost, SyncMirror } from './sync-channel';

type Slices = { a: number; b: string };
type Command = { type: 'ping' };

describe('SyncHost and SyncMirror', () => {
  it('sends published slices to mirrors', () => {
    const factory = bus();
    const host = new SyncHost<Slices>('x', 1, { factory });
    const received: unknown[] = [];
    new SyncMirror<Slices>('x', 1, ['a', 'b'], (key, value) => received.push([key, value]), factory);
    host.publish('a', 2);
    expect(received).toEqual([['a', 2]]);
  });

  it('answers a late mirror with the latest values', () => {
    const factory = bus();
    const host = new SyncHost<Slices>('x', 1, { factory });
    host.publish('a', 1);
    host.publish('b', 'hi');
    host.publish('a', 3);
    const received = new Map<string, unknown>();
    new SyncMirror<Slices>('x', 1, ['a', 'b'], (key, value) => received.set(key, value), factory);
    expect(Object.fromEntries(received)).toEqual({ a: 3, b: 'hi' });
  });

  it('ignores windows running another protocol version', () => {
    const factory = bus();
    const host = new SyncHost<Slices>('x', 2, { factory });
    const received: unknown[] = [];
    const warn = console.warn;
    console.warn = () => undefined;
    new SyncMirror<Slices>('x', 1, ['a'], (key, value) => received.push(value), factory);
    host.publish('a', 1);
    console.warn = warn;
    expect(received).toEqual([]);
  });

  it('delivers only valid commands to the host', () => {
    const factory = bus();
    const commands: Command[] = [];
    new SyncHost<Slices, Command>('x', 1, {
      factory,
      isCommand: (value): value is Command => (value as Command)?.type === 'ping',
      onCommand: (command) => commands.push(command),
    });
    const mirror = new SyncMirror<Slices, Command>('x', 1, ['a'], () => undefined, factory);
    mirror.send({ type: 'ping' });
    mirror.send({ type: 'other' } as unknown as Command);
    expect(commands).toEqual([{ type: 'ping' }]);
  });

  it('keeps an inactive host silent, and sends everything once it becomes active', () => {
    const factory = bus();
    let active = false;
    const commands: Command[] = [];
    const host = new SyncHost<Slices, Command>('x', 1, {
      factory,
      isActive: () => active,
      isCommand: (value): value is Command => (value as Command)?.type === 'ping',
      onCommand: (command) => commands.push(command),
    });
    const received: unknown[] = [];
    const mirror = new SyncMirror<Slices, Command>('x', 1, ['a', 'b'], (key, value) => received.push([key, value]), factory);
    host.publish('a', 1);
    mirror.request();
    mirror.send({ type: 'ping' });
    expect(received).toEqual([]);
    expect(commands).toEqual([]);

    active = true;
    host.resend();
    expect(received).toEqual([['a', 1]]);
  });

  it('lets only the active one of two hosts answer a mirror', () => {
    const factory = bus();
    let first = true;
    const a = new SyncHost<Slices>('x', 1, { factory, isActive: () => first });
    const b = new SyncHost<Slices>('x', 1, { factory, isActive: () => !first });
    a.publish('a', 1);
    b.publish('a', 2);
    const received = new Map<string, unknown>();
    new SyncMirror<Slices>('x', 1, ['a'], (key, value) => received.set(key, value), factory);
    expect(received.get('a')).toBe(1);
    first = false;
    b.resend();
    expect(received.get('a')).toBe(2);
  });
});

import { bus } from './testing-channel';
import { WindowLease } from './window-lease';

describe('WindowLease', () => {
  it('goes to the window that claimed it last', () => {
    const factory = bus();
    const a = new WindowLease('dm', 'a', factory, () => 1);
    const b = new WindowLease('dm', 'b', factory, () => 2);
    a.claim();
    expect(a.held).toBe(true);
    b.claim();
    expect([a.held, b.held]).toEqual([false, true]);
  });

  it('tells listeners when it is gained and lost', () => {
    const factory = bus();
    const a = new WindowLease('dm', 'a', factory, () => 1);
    const b = new WindowLease('dm', 'b', factory, () => 2);
    const changes: boolean[] = [];
    a.onChange((held) => changes.push(held));
    a.claim();
    a.claim();
    b.claim();
    expect(changes).toEqual([true, false]);
  });

  it('keeps the newer claim when an older one arrives late', () => {
    const factory = bus();
    let time = 5;
    const a = new WindowLease('dm', 'a', factory, () => time);
    const b = new WindowLease('dm', 'b', factory, () => time);
    a.claim();
    time = 3; // b's clock reading is older, as if its claim crossed a's on the way.
    b.claim();
    expect([a.held, b.held]).toEqual([true, false]);
  });

  it('settles claims made in the same millisecond by id', () => {
    const factory = bus();
    const a = new WindowLease('dm', 'a', factory, () => 1);
    const b = new WindowLease('dm', 'b', factory, () => 1);
    b.claim();
    a.claim();
    expect([a.held, b.held]).toEqual([false, true]);
  });

  it('lets other windows know when the holder lets go', () => {
    const factory = bus();
    const a = new WindowLease('dm', 'a', factory, () => 1);
    const b = new WindowLease('dm', 'b', factory, () => 2);
    b.onReleasedElsewhere(() => b.claim());
    a.claim();
    a.release();
    expect([a.held, b.held]).toEqual([false, true]);
  });
});

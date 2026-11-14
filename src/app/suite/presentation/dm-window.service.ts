import { DOCUMENT } from '@angular/common';
import { DestroyRef, Service, inject, signal } from '@angular/core';
import { WindowLease } from '../../shared/sync/window-lease';
import { newId } from '../../shared/util/id';

const LEASE_CHANNEL = 'dnd-dm-window';

/**
 * DM side: which DM window speaks to the player screen. The DM may have the suite open in several tabs;
 * only the one used last publishes to players and answers them, so an older tab can't show them
 * outdated areas, markers or views. Using another tab (focusing, clicking or typing in it) hands over.
 */
@Service()
export class DmWindowService {
  private readonly document = inject(DOCUMENT);
  private readonly _active = signal(false);

  /** Whether this window is the one players follow. */
  readonly active = this._active.asReadonly();

  constructor() {
    const view = this.document.defaultView;
    if (!view || typeof BroadcastChannel === 'undefined') {
      // Server-side rendering, or a browser without cross-window messaging: this is the only window.
      this._active.set(!!view);
      return;
    }
    const lease = new WindowLease(LEASE_CHANNEL, newId());
    lease.onChange((held) => this._active.set(held));
    // The active window is closing: a window the DM can see takes over.
    lease.onReleasedElsewhere(() => {
      if (this.document.visibilityState === 'visible') {
        lease.claim();
      }
    });

    const claim = () => {
      if (!lease.held) {
        lease.claim();
      }
    };
    const options = { capture: true };
    view.addEventListener('focus', claim);
    view.addEventListener('pointerdown', claim, options);
    view.addEventListener('keydown', claim, options);
    view.addEventListener('pagehide', () => lease.release());
    inject(DestroyRef).onDestroy(() => {
      view.removeEventListener('focus', claim);
      view.removeEventListener('pointerdown', claim, options);
      view.removeEventListener('keydown', claim, options);
      lease.release();
      lease.close();
    });

    // A newly opened DM window is the one being used.
    lease.claim();
  }
}

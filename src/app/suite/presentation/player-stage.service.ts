import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Injector,
  Service,
  computed,
  effect,
  inject,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import { SyncHost } from '../../shared/sync/sync-channel';
import { localPref } from '../../shared/storage/local-pref';
import { suiteApp } from '../suite-apps';
import { DmWindowService } from './dm-window.service';
import { PlayerWindowService } from './player-window.service';
import {
  STAGE_CHANNEL,
  STAGE_PROTOCOL,
  Stage,
  StageState,
  endLink,
  parseStage,
  parseStageState,
  presentStage,
  sameStage,
} from './stage';

const STAGE_PREF_KEY = 'dnd-suite-player-stage';
const EMPTY_STAGE: StageState = { current: null, beforeLink: null };
const stagePref = localPref<StageState>(STAGE_PREF_KEY, EMPTY_STAGE, {
  parse: (raw) => parseStageState(JSON.parse(raw)),
});

/**
 * DM side: the one owner of what the players see. Apps put themselves on the stage; the stage tells the
 * player window which app to show and starts that app's publisher. Use it in the DM window only;
 * the player window follows through `PlayerStageMirror`. Every DM window keeps the same stage (it is shared
 * through localStorage), and only the one used last tells the player window about it.
 */
@Service()
export class PlayerStageService {
  private readonly injector = inject(Injector);
  private readonly playerWindow = inject(PlayerWindowService);
  private readonly dmWindow = inject(DmWindowService);
  private readonly state = signal<StageState>(stagePref.read(), { equal: sameStageState });
  private readonly host = new SyncHost<{ stage: Stage | null }>(STAGE_CHANNEL, STAGE_PROTOCOL, {
    isActive: () => untracked(this.dmWindow.active),
  });
  private readonly startedHosts = new Set<string>();

  readonly stage = computed(() => this.state().current, { equal: sameStage });

  constructor() {
    effect(() => stagePref.write(this.state()));
    effect(() => {
      const stage = this.stage();
      this.host.publish('stage', stage);
      if (stage) {
        untracked(() => void this.startHost(stage.app));
      }
    });
    effect(() => {
      if (this.dmWindow.active()) {
        untracked(() => this.host.resend());
      }
    });

    // Another DM window changed the stage.
    const view = inject(DOCUMENT).defaultView;
    if (view) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === STAGE_PREF_KEY) {
          this.state.set(stagePref.read());
        }
      };
      view.addEventListener('storage', onStorage);
      inject(DestroyRef).onDestroy(() => view.removeEventListener('storage', onStorage));
    }
  }

  /** Whether players see this app (and this map, when given). */
  isShowing(app: string, mapId?: string | null, mode?: Stage['mode']): boolean {
    const stage = this.stage();
    return (
      stage?.app === app && (mapId === undefined || stage.mapId === mapId) && (mode === undefined || stage.mode === mode)
    );
  }

  /**
   * Shows something to the players, replacing whatever they saw. With `openWindow`, also opens the player
   * window if it isn't open yet; that only works when called straight from a click handler.
   */
  present(stage: Stage, options: { openWindow?: boolean } = {}): void {
    this.state.update((state) => presentStage(state, stage));
    if (options.openWindow) {
      this.playerWindow.open();
    }
  }

  /** Players see the waiting message. */
  hide(): void {
    this.state.update((state) => presentStage(state, null));
  }

  /** Hides the app (or one of its maps) if it is what players see, e.g. because it was deleted. */
  hideIfShowing(app: string, mapId?: string): void {
    if (this.isShowing(app, mapId)) {
      this.hide();
    }
  }

  /** Ends a quick look from a link, returning players to what they saw before it. */
  endLink(): void {
    this.state.update(endLink);
  }

  /** The stage as saved in a project file. */
  exportStage(): Stage | null {
    return this.stage();
  }

  importStage(saved: unknown): void {
    this.state.set({ current: parseStage(saved), beforeLink: null });
  }

  private async startHost(appId: string): Promise<void> {
    const presenter = suiteApp(appId)?.player;
    if (!presenter || this.startedHosts.has(appId)) {
      return;
    }
    this.startedHosts.add(appId);
    try {
      const start = await presenter.loadHost();
      runInInjectionContext(this.injector, start);
    } catch (error) {
      this.startedHosts.delete(appId);
      console.error(`Could not start the player view of ${appId}`, error);
    }
  }
}

function sameStageState(a: StageState, b: StageState): boolean {
  return sameStage(a.current, b.current) && sameStage(a.beforeLink, b.beforeLink);
}

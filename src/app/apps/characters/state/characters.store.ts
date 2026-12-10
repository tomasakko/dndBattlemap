import { Service, computed, signal } from '@angular/core';
import type { Statblock } from '../../../shared/creatures/statblock';
import { PersistedState } from '../../../shared/storage/persisted-state';
import { newId } from '../../../shared/util/id';
import { Character, CharactersState, EMPTY_CHARACTERS, characterName } from '../domain/model';
import { CHARACTERS_SCHEMA } from '../domain/schema';
import type { CharacterSheet } from '../domain/sheet';

/** Typing on a character sheet is saved once it settles. */
const SAVE_SOON_MS = 400;

/** The Characters app's data, and the only copy of it. */
@Service()
export class CharactersStore {
  private readonly persisted = PersistedState.browser(
    CHARACTERS_SCHEMA,
    'dnd-characters',
    'dnd-characters',
  );
  private readonly state = signal<CharactersState>(EMPTY_CHARACTERS);
  private restorePromise?: Promise<void>;

  /** Sorted by name, as the list shows them. */
  readonly characters = computed(() =>
    [...this.state().characters].sort((a, b) => characterName(a).localeCompare(characterName(b))),
  );
  readonly restored = signal(false);
  readonly persistenceError = signal<string | null>(null);

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => void this.persisted.flush());
    }
  }

  ensureRestored(): Promise<void> {
    this.restorePromise ??= this.restore();
    return this.restorePromise;
  }

  find(id: string | null | undefined): Character | undefined {
    return this.state().characters.find((c) => c.id === id);
  }

  /** Replaces all data, e.g. from a project file. */
  replace(state: CharactersState): void {
    this.commit(state);
  }

  createSheet(sheet: CharacterSheet): string {
    return this.add({ id: newId(), kind: 'sheet', sheet });
  }

  createStatblock(statblock: Statblock, baseCreature?: string): string {
    return this.add({
      id: newId(),
      kind: 'statblock',
      statblock,
      ...(baseCreature ? { baseCreature } : {}),
    });
  }

  /** Sheets save as the DM types, so the save waits until the typing settles. */
  updateSheet(id: string, change: (sheet: CharacterSheet) => CharacterSheet): void {
    this.update(id, (c) => (c.kind === 'sheet' ? { ...c, sheet: change(c.sheet) } : c), {
      soon: true,
    });
  }

  setStatblock(id: string, statblock: Statblock): void {
    this.update(id, (c) => (c.kind === 'statblock' ? { ...c, statblock } : c));
  }

  /** Copies a character, e.g. a second bandit, and returns the copy's id. */
  duplicate(id: string): string | null {
    const original = this.find(id);
    if (!original) {
      return null;
    }
    const copy = structuredClone(original);
    copy.id = newId();
    if (copy.kind === 'sheet') {
      copy.sheet.name = `${characterName(original)} (copy)`;
    } else {
      copy.statblock.name = `${characterName(original)} (copy)`;
    }
    return this.add(copy);
  }

  remove(id: string): void {
    this.commit({ characters: this.state().characters.filter((c) => c.id !== id) });
  }

  async exportState(): Promise<CharactersState> {
    await this.ensureRestored();
    await this.persisted.flush();
    return this.state();
  }

  private add(character: Character): string {
    this.commit({ characters: [...this.state().characters, character] });
    return character.id;
  }

  private update(
    id: string,
    change: (c: Character) => Character,
    options: { soon?: boolean } = {},
  ): void {
    this.commit(
      { characters: this.state().characters.map((c) => (c.id === id ? change(c) : c)) },
      options,
    );
  }

  private commit(next: CharactersState, options: { soon?: boolean } = {}): void {
    this.state.set(next);
    if (options.soon) {
      this.persisted.saveSoon(
        () => this.state(),
        SAVE_SOON_MS,
        (error) => this.saveResult(error),
      );
    } else {
      this.persisted.save(next).then(
        () => this.saveResult(null),
        (error: unknown) => this.saveResult(error),
      );
    }
  }

  private saveResult(error: unknown): void {
    if (error) {
      console.error('Could not save characters', error);
      this.persistenceError.set(
        'Characters could not be saved. They may be lost when you leave this page.',
      );
    } else {
      this.persistenceError.set(null);
    }
  }

  private async restore(): Promise<void> {
    if (typeof window === 'undefined') {
      this.restored.set(true);
      return;
    }
    try {
      const saved = await this.persisted.load();
      if (saved) {
        this.state.set(saved);
      }
    } catch (error) {
      console.error('Could not restore characters', error);
      this.persistenceError.set('Saved characters could not be restored.');
    } finally {
      this.restored.set(true);
    }
  }
}

import { Service, computed, signal } from '@angular/core';
import type { Statblock } from '../../../shared/creatures/statblock';
import { PersistedState } from '../../../shared/storage/persisted-state';
import { newId } from '../../../shared/util/id';
import { Character, CharactersState, EMPTY_CHARACTERS, characterName } from '../domain/model';
import { CHARACTERS_SCHEMA } from '../domain/schema';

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

  createStatblock(statblock: Statblock, baseCreature?: string): string {
    const character: Character = {
      id: newId(),
      kind: 'statblock',
      statblock,
      ...(baseCreature ? { baseCreature } : {}),
    };
    this.commit({ characters: [...this.state().characters, character] });
    return character.id;
  }

  setStatblock(id: string, statblock: Statblock): void {
    this.commit({
      characters: this.state().characters.map((c) => (c.id === id ? { ...c, statblock } : c)),
    });
  }

  remove(id: string): void {
    this.commit({ characters: this.state().characters.filter((c) => c.id !== id) });
  }

  async exportState(): Promise<CharactersState> {
    await this.ensureRestored();
    return this.state();
  }

  private commit(next: CharactersState): void {
    this.state.set(next);
    this.persisted.save(next).then(
      () => this.saveResult(null),
      (error: unknown) => this.saveResult(error),
    );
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

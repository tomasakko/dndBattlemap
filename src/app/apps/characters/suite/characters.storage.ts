import { inject } from '@angular/core';
import { fromSaved, toEnvelope } from '../../../shared/storage/persisted-state';
import type { AppStorage } from '../../../suite/app-storage';
import { EMPTY_CHARACTERS } from '../domain/model';
import { CHARACTERS_SCHEMA } from '../domain/schema';
import { CharactersStore } from '../state/characters.store';

/** Characters in project files, in the same versioned format as the browser copy. */
export const charactersStorage: AppStorage = {
  async export() {
    return toEnvelope(CHARACTERS_SCHEMA, await inject(CharactersStore).exportState());
  },

  async summary() {
    const { characters } = await inject(CharactersStore).exportState();
    return characters.length > 0
      ? [{ count: characters.length, label: characters.length === 1 ? 'character' : 'characters' }]
      : [];
  },

  async clear() {
    const store = inject(CharactersStore);
    await store.ensureRestored();
    store.replace(EMPTY_CHARACTERS);
  },

  async import(data) {
    const store = inject(CharactersStore);
    const state = fromSaved(CHARACTERS_SCHEMA, data);
    await store.ensureRestored();
    store.replace(state);
  },
};

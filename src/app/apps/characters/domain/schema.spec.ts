import { fromSaved, toEnvelope } from '../../../shared/storage/persisted-state';
import { blankStatblock } from '../../../shared/creatures/statblock-view/statblock-edits';
import type { CharactersState } from './model';
import { CHARACTERS_SCHEMA } from './schema';

const state: CharactersState = {
  characters: [
    { id: 'a', kind: 'statblock', statblock: blankStatblock('Bandit'), baseCreature: 'MM-bandit' },
    { id: 'b', kind: 'statblock', statblock: blankStatblock('Guard') },
  ],
};

describe('characters saved data', () => {
  it('reads back what it saved', () => {
    expect(fromSaved(CHARACTERS_SCHEMA, toEnvelope(CHARACTERS_SCHEMA, state))).toEqual(state);
  });

  it('fills in missing statblock fields', () => {
    const saved = { characters: [{ id: 'a', kind: 'statblock', statblock: { name: 'Old' } }] };
    const [character] = fromSaved(CHARACTERS_SCHEMA, saved).characters;
    expect(character.statblock.name).toBe('Old');
    expect(character.statblock.abilities.str).toBe(10);
    expect(character.statblock.traits).toEqual([]);
  });

  it('leaves out characters of an unknown kind', () => {
    const saved = {
      characters: [{ id: 'x', kind: 'sheet', sheet: { name: 'Elara' } }, state.characters[0]],
    };
    expect(fromSaved(CHARACTERS_SCHEMA, saved).characters).toEqual([state.characters[0]]);
  });

  it('rejects broken data', () => {
    expect(() => fromSaved(CHARACTERS_SCHEMA, {})).toThrowError('No characters in file');
    expect(() =>
      fromSaved(CHARACTERS_SCHEMA, { characters: [{ kind: 'statblock' }] }),
    ).toThrowError('Invalid character data');
    expect(() =>
      fromSaved(CHARACTERS_SCHEMA, { characters: [state.characters[0], state.characters[0]] }),
    ).toThrowError('Two characters have the same id');
  });
});

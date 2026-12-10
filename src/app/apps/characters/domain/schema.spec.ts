import { fromSaved, toEnvelope } from '../../../shared/storage/persisted-state';
import { blankStatblock } from '../../../shared/creatures/statblock-view/statblock-edits';
import type { CharactersState } from './model';
import { CHARACTERS_SCHEMA } from './schema';
import { blankSheet } from './sheet';

const state: CharactersState = {
  characters: [
    {
      id: 'a',
      kind: 'sheet',
      sheet: { ...blankSheet('Elara'), skills: { arcana: 2 }, saves: ['int'] },
    },
    { id: 'b', kind: 'statblock', statblock: blankStatblock('Bandit'), baseCreature: 'MM-bandit' },
  ],
};

describe('characters saved data', () => {
  it('reads back what it saved', () => {
    expect(fromSaved(CHARACTERS_SCHEMA, toEnvelope(CHARACTERS_SCHEMA, state))).toEqual(state);
  });

  it('fills in missing sheet fields and drops unknown skills', () => {
    const saved = {
      characters: [
        {
          id: 'a',
          kind: 'sheet',
          sheet: { name: 'Old', level: 40, skills: { flying: 1, arcana: 3 } },
        },
      ],
    };
    const [character] = fromSaved(CHARACTERS_SCHEMA, saved).characters;
    expect(character.kind === 'sheet' && character.sheet).toEqual({
      ...blankSheet('Old'),
      level: 20,
      languages: '',
      skills: {},
    });
  });

  it('rejects broken data', () => {
    expect(() => fromSaved(CHARACTERS_SCHEMA, {})).toThrowError('No characters in file');
    expect(() =>
      fromSaved(CHARACTERS_SCHEMA, { characters: [{ id: 'x', kind: 'dragon' }] }),
    ).toThrowError('Invalid character data');
    expect(() =>
      fromSaved(CHARACTERS_SCHEMA, { characters: [state.characters[0], state.characters[0]] }),
    ).toThrowError('Two characters have the same id');
  });
});

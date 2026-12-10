import type { Ability, Movement, Statblock } from '../statblock';
import type { EntryChange } from './statblock-entries/statblock-entries';
import type { EntryKey } from './statblock-editor/statblock-editor';

/** Text fields of a statblock, as the statblock editor reports them. */
export type StatblockTextKey =
  | 'name'
  | 'size'
  | 'type'
  | 'alignment'
  | 'armorNote'
  | 'hitDice'
  | 'skills'
  | 'senses'
  | 'languages';
export type StatblockNumberKey = 'armorClass' | 'hitPoints';

/**
 * Pure updates for a statblock being edited, matching the statblock editor's outputs.
 * Every app that edits a statblock applies them to its own draft.
 */
export const statblockEdits = {
  text: (s: Statblock, key: StatblockTextKey, value: string): Statblock => ({ ...s, [key]: value }),
  number: (s: Statblock, key: StatblockNumberKey, value: string): Statblock => ({
    ...s,
    [key]: Number(value) || 0,
  }),
  speed: (s: Statblock, movement: Movement, value: string): Statblock => ({
    ...s,
    speed: { ...s.speed, [movement]: value },
  }),
  ability: (s: Statblock, ability: Ability, value: string): Statblock => ({
    ...s,
    abilities: { ...s.abilities, [ability]: Number(value) || 0 },
  }),
  entry: (s: Statblock, key: EntryKey, change: EntryChange): Statblock => ({
    ...s,
    [key]: s[key].map((entry, index) =>
      index === change.index ? { ...entry, [change.field]: change.value } : entry,
    ),
  }),
  addEntry: (s: Statblock, key: EntryKey): Statblock => ({
    ...s,
    [key]: [...s[key], { name: '', description: '' }],
  }),
  removeEntry: (s: Statblock, key: EntryKey, index: number): Statblock => ({
    ...s,
    [key]: s[key].filter((_, i) => i !== index),
  }),
};

/** A statblock with nothing filled in yet, for a creature made from scratch. */
export function blankStatblock(name = ''): Statblock {
  return {
    name,
    size: 'Medium',
    type: 'humanoid',
    alignment: '',
    armorClass: 10,
    armorNote: '',
    hitPoints: 4,
    hitDice: '1d8',
    speed: { walk: '30 ft.', fly: '', swim: '', burrow: '', climb: '' },
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    skills: '',
    senses: '',
    languages: '',
    traits: [],
    actions: [],
  };
}

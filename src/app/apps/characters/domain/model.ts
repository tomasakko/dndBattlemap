import type { Statblock } from '../../../shared/creatures/statblock';

/**
 * A character made in the Characters app, kept apart from any battlemap.
 * For now every character is an NPC/enemy statblock; `kind` leaves room for other kinds later.
 */
export type Character = StatblockCharacter;

export interface StatblockCharacter {
  id: string;
  kind: 'statblock';
  statblock: Statblock;
  /** Bestiary creature it was started from, if any; shown as a hint and used to reset it. */
  baseCreature?: string;
}

/** Everything the Characters app saves. */
export interface CharactersState {
  characters: Character[];
}

export const EMPTY_CHARACTERS: CharactersState = { characters: [] };

export function characterName(character: Character): string {
  return character.statblock.name.trim() || 'Unnamed character';
}

/** Short grey text under the name in the list, e.g. "Medium humanoid". */
export function characterSummary(character: Character): string {
  const { size, type } = character.statblock;
  return [size, type].filter((part) => part.trim()).join(' ') || 'Statblock';
}

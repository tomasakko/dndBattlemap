import type { Statblock } from '../../../shared/creatures/statblock';
import type { CharacterSheet } from './sheet';

/**
 * A character made in the Characters app, kept apart from any battlemap.
 * - `sheet`: a full character sheet, for player characters and important NPCs.
 * - `statblock`: the standard monster statblock, for NPCs and enemies.
 */
export type Character = SheetCharacter | StatblockCharacter;

export type CharacterKind = Character['kind'];

export interface SheetCharacter {
  id: string;
  kind: 'sheet';
  sheet: CharacterSheet;
}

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
  const name = character.kind === 'sheet' ? character.sheet.name : character.statblock.name;
  return name.trim() || 'Unnamed character';
}

/** Short grey text under the name in the list, e.g. "Level 3 Wizard" or "Medium humanoid". */
export function characterSummary(character: Character): string {
  if (character.kind === 'sheet') {
    const { level, species, className } = character.sheet;
    return [`Level ${level}`, species, className].filter((part) => part.trim()).join(' ');
  }
  const { size, type } = character.statblock;
  return [size, type].filter((part) => part.trim()).join(' ') || 'Statblock';
}

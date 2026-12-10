import { ABILITIES, MOVEMENTS } from '../../../shared/creatures/statblock';
import type { Ability, Movement, StatEntry, Statblock } from '../../../shared/creatures/statblock';
import type { Schema } from '../../../shared/storage/persisted-state';
import type { Character, CharactersState } from './model';
import { blankSheet, isSkill } from './sheet';
import type { Attack, CharacterSheet, Skill, SkillLevel } from './sheet';

/**
 * Saved Characters data.
 * - Version 1: `CharactersState`, a list of character sheets and statblocks.
 */
export const CHARACTERS_SCHEMA: Schema<CharactersState> = {
  name: 'characters',
  version: 1,
  // Nothing was saved before version 1.
  migrate: (data) => data,
  validate: validateState,
};

function validateState(saved: unknown): CharactersState {
  const data = saved as { characters?: unknown } | null;
  if (!data || typeof data !== 'object' || !Array.isArray(data.characters)) {
    throw new Error('No characters in file');
  }
  const characters = data.characters.map(validateCharacter);
  if (new Set(characters.map((c) => c.id)).size !== characters.length) {
    throw new Error('Two characters have the same id');
  }
  return { characters };
}

function validateCharacter(saved: unknown): Character {
  const data = saved as Partial<
    Record<'id' | 'kind' | 'sheet' | 'statblock' | 'baseCreature', unknown>
  > | null;
  if (!data || typeof data !== 'object' || typeof data.id !== 'string' || !data.id) {
    throw new Error('Invalid character data');
  }
  if (data.kind === 'sheet') {
    return { id: data.id, kind: 'sheet', sheet: validateSheet(data.sheet) };
  }
  if (data.kind === 'statblock') {
    return {
      id: data.id,
      kind: 'statblock',
      statblock: validateStatblock(data.statblock),
      ...(typeof data.baseCreature === 'string' ? { baseCreature: data.baseCreature } : {}),
    };
  }
  throw new Error('Invalid character data');
}

export function validateSheet(saved: unknown): CharacterSheet {
  const data = saved as Partial<Record<keyof CharacterSheet, unknown>> | null;
  if (!data || typeof data !== 'object' || typeof data.name !== 'string') {
    throw new Error('Invalid character sheet');
  }
  const base = blankSheet();
  return {
    name: data.name,
    playerName: text(data.playerName),
    className: text(data.className),
    level: Math.min(20, Math.max(1, Math.round(number(data.level, 1)))),
    species: text(data.species),
    background: text(data.background),
    alignment: text(data.alignment),
    experience: number(data.experience, 0),
    abilities: abilities(data.abilities, base.abilities),
    saves: Array.isArray(data.saves)
      ? ABILITIES.filter((a) => (data.saves as unknown[]).includes(a))
      : [],
    skills: skills(data.skills),
    armorClass: number(data.armorClass, base.armorClass),
    speed: text(data.speed, base.speed),
    initiativeBonus: number(data.initiativeBonus, 0),
    maxHp: number(data.maxHp, base.maxHp),
    currentHp: number(data.currentHp, number(data.maxHp, base.maxHp)),
    tempHp: number(data.tempHp, 0),
    hitDice: text(data.hitDice, base.hitDice),
    attacks: list(data.attacks, attack),
    features: list(data.features, entry),
    proficiencies: text(data.proficiencies),
    languages: text(data.languages),
    equipment: text(data.equipment),
    spells: text(data.spells),
    personality: text(data.personality),
    ideals: text(data.ideals),
    bonds: text(data.bonds),
    flaws: text(data.flaws),
    notes: text(data.notes),
  };
}

export function validateStatblock(saved: unknown): Statblock {
  const data = saved as Partial<Record<keyof Statblock, unknown>> | null;
  if (!data || typeof data !== 'object' || typeof data.name !== 'string') {
    throw new Error('Invalid statblock');
  }
  const speed = (data.speed ?? {}) as Partial<Record<Movement, unknown>>;
  return {
    name: data.name,
    size: text(data.size),
    type: text(data.type),
    alignment: text(data.alignment),
    armorClass: number(data.armorClass, 0),
    armorNote: text(data.armorNote),
    hitPoints: number(data.hitPoints, 0),
    hitDice: text(data.hitDice),
    speed: Object.fromEntries(MOVEMENTS.map((m) => [m, text(speed[m])])) as Statblock['speed'],
    abilities: abilities(data.abilities, { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }),
    skills: text(data.skills),
    senses: text(data.senses),
    languages: text(data.languages),
    traits: list(data.traits, entry),
    actions: list(data.actions, entry),
  };
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function number(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function abilities(value: unknown, fallback: Record<Ability, number>): Record<Ability, number> {
  const data = (value ?? {}) as Partial<Record<Ability, unknown>>;
  return Object.fromEntries(ABILITIES.map((a) => [a, number(data[a], fallback[a])])) as Record<
    Ability,
    number
  >;
}

function skills(value: unknown): Partial<Record<Skill, SkillLevel>> {
  if (!value || typeof value !== 'object') {
    return {};
  }
  const result: Partial<Record<Skill, SkillLevel>> = {};
  for (const [skill, level] of Object.entries(value)) {
    if (isSkill(skill) && (level === 1 || level === 2)) {
      result[skill] = level;
    }
  }
  return result;
}

function list<K extends string, T>(
  value: unknown,
  read: (item: Partial<Record<K, unknown>>) => T,
): T[] {
  return Array.isArray(value)
    ? value
        .filter((item): item is Partial<Record<K, unknown>> => !!item && typeof item === 'object')
        .map(read)
    : [];
}

function entry(item: Partial<Record<keyof StatEntry, unknown>>): StatEntry {
  return { name: text(item.name), description: text(item.description) };
}

function attack(item: Partial<Record<keyof Attack, unknown>>): Attack {
  return { name: text(item.name), bonus: text(item.bonus), damage: text(item.damage) };
}

import type { Ability, StatEntry } from '../../../shared/creatures/statblock';

/** The eighteen skills of the character sheet, each with the ability it uses. */
export const SKILLS = [
  { id: 'acrobatics', label: 'Acrobatics', ability: 'dex' },
  { id: 'animalHandling', label: 'Animal Handling', ability: 'wis' },
  { id: 'arcana', label: 'Arcana', ability: 'int' },
  { id: 'athletics', label: 'Athletics', ability: 'str' },
  { id: 'deception', label: 'Deception', ability: 'cha' },
  { id: 'history', label: 'History', ability: 'int' },
  { id: 'insight', label: 'Insight', ability: 'wis' },
  { id: 'intimidation', label: 'Intimidation', ability: 'cha' },
  { id: 'investigation', label: 'Investigation', ability: 'int' },
  { id: 'medicine', label: 'Medicine', ability: 'wis' },
  { id: 'nature', label: 'Nature', ability: 'int' },
  { id: 'perception', label: 'Perception', ability: 'wis' },
  { id: 'performance', label: 'Performance', ability: 'cha' },
  { id: 'persuasion', label: 'Persuasion', ability: 'cha' },
  { id: 'religion', label: 'Religion', ability: 'int' },
  { id: 'sleightOfHand', label: 'Sleight of Hand', ability: 'dex' },
  { id: 'stealth', label: 'Stealth', ability: 'dex' },
  { id: 'survival', label: 'Survival', ability: 'wis' },
] as const satisfies readonly { id: string; label: string; ability: Ability }[];

export type Skill = (typeof SKILLS)[number]['id'];

/** Proficiency in a skill: none, proficient (adds the bonus) or expertise (adds it twice). */
export type SkillLevel = 0 | 1 | 2;

export const ABILITY_NAMES: Record<Ability, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};

export interface Attack {
  name: string;
  /** Attack bonus or save DC, as written, e.g. "+5" or "DC 13". */
  bonus: string;
  /** Damage and type, e.g. "1d8+3 slashing". */
  damage: string;
}

/** A player-style character sheet (D&D 5e). Modifiers, saves and skills are worked out from it, not stored. */
export interface CharacterSheet {
  name: string;
  playerName: string;
  className: string;
  level: number;
  species: string;
  background: string;
  alignment: string;
  experience: number;
  abilities: Record<Ability, number>;
  /** Abilities whose saving throws the character is proficient in. */
  saves: Ability[];
  /** Only skills with proficiency or expertise are listed. */
  skills: Partial<Record<Skill, SkillLevel>>;
  armorClass: number;
  speed: string;
  /** Extra initiative on top of the Dexterity modifier, e.g. from the Alert feat. */
  initiativeBonus: number;
  maxHp: number;
  currentHp: number;
  tempHp: number;
  hitDice: string;
  attacks: Attack[];
  features: StatEntry[];
  proficiencies: string;
  languages: string;
  equipment: string;
  spells: string;
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  notes: string;
}

export function blankSheet(name = ''): CharacterSheet {
  return {
    name,
    playerName: '',
    className: '',
    level: 1,
    species: '',
    background: '',
    alignment: '',
    experience: 0,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    saves: [],
    skills: {},
    armorClass: 10,
    speed: '30 ft.',
    initiativeBonus: 0,
    maxHp: 10,
    currentHp: 10,
    tempHp: 0,
    hitDice: '1d8',
    attacks: [],
    features: [],
    proficiencies: '',
    languages: 'Common',
    equipment: '',
    spells: '',
    personality: '',
    ideals: '',
    bonds: '',
    flaws: '',
    notes: '',
  };
}

export function modifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/** +2 at levels 1–4, +3 at 5–8, … up to +6 at 17–20. */
export function proficiencyBonus(level: number): number {
  const clamped = Math.min(20, Math.max(1, Math.floor(level) || 1));
  return 2 + Math.floor((clamped - 1) / 4);
}

export function saveBonus(sheet: CharacterSheet, ability: Ability): number {
  return (
    modifier(sheet.abilities[ability]) +
    (sheet.saves.includes(ability) ? proficiencyBonus(sheet.level) : 0)
  );
}

export function skillBonus(sheet: CharacterSheet, skill: Skill): number {
  const ability = SKILLS.find((s) => s.id === skill)!.ability;
  return (
    modifier(sheet.abilities[ability]) + (sheet.skills[skill] ?? 0) * proficiencyBonus(sheet.level)
  );
}

export function initiative(sheet: CharacterSheet): number {
  return modifier(sheet.abilities.dex) + sheet.initiativeBonus;
}

export function passivePerception(sheet: CharacterSheet): number {
  return 10 + skillBonus(sheet, 'perception');
}

/** "+3", "0" or "-1". */
export function signed(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function isSkill(value: unknown): value is Skill {
  return SKILLS.some((s) => s.id === value);
}

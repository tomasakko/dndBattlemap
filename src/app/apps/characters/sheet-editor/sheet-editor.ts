import { Component, computed, inject, input } from '@angular/core';
import { ABILITIES } from '../../../shared/creatures/statblock';
import type { Ability, StatEntry } from '../../../shared/creatures/statblock';
import { StatblockEntries } from '../../../shared/creatures/statblock-view/statblock-entries/statblock-entries';
import type { EntryChange } from '../../../shared/creatures/statblock-view/statblock-entries/statblock-entries';
import type { SheetCharacter } from '../domain/model';
import {
  ABILITY_NAMES,
  SKILLS,
  initiative,
  modifier,
  passivePerception,
  proficiencyBonus,
  saveBonus,
  signed,
  skillBonus,
} from '../domain/sheet';
import type { Attack, CharacterSheet, Skill, SkillLevel } from '../domain/sheet';
import { CharactersStore } from '../state/characters.store';

type TextKey = {
  [K in keyof CharacterSheet]: CharacterSheet[K] extends string ? K : never;
}[keyof CharacterSheet];
type NumberKey = {
  [K in keyof CharacterSheet]: CharacterSheet[K] extends number ? K : never;
}[keyof CharacterSheet];

/** A D&D 5e character sheet. Every change is saved straight away; modifiers are worked out as you type. */
@Component({
  selector: 'app-sheet-editor',
  imports: [StatblockEntries],
  templateUrl: './sheet-editor.html',
  styleUrl: './sheet-editor.css',
})
export class SheetEditor {
  private readonly store = inject(CharactersStore);

  readonly character = input.required<SheetCharacter>();

  protected readonly sheet = computed(() => this.character().sheet);
  protected readonly abilities = ABILITIES;
  protected readonly abilityNames = ABILITY_NAMES;
  protected readonly skills = SKILLS;
  protected readonly signed = signed;
  protected readonly proficiency = computed(() => proficiencyBonus(this.sheet().level));
  protected readonly initiative = computed(() => initiative(this.sheet()));
  protected readonly passivePerception = computed(() => passivePerception(this.sheet()));
  protected readonly notes: { key: TextKey; label: string; rows: number }[] = [
    { key: 'proficiencies', label: 'Other proficiencies', rows: 3 },
    { key: 'languages', label: 'Languages', rows: 2 },
    { key: 'equipment', label: 'Equipment', rows: 4 },
    { key: 'spells', label: 'Spells', rows: 4 },
    { key: 'personality', label: 'Personality traits', rows: 2 },
    { key: 'ideals', label: 'Ideals', rows: 2 },
    { key: 'bonds', label: 'Bonds', rows: 2 },
    { key: 'flaws', label: 'Flaws', rows: 2 },
    { key: 'notes', label: 'Notes', rows: 4 },
  ];

  protected abilityModifier(ability: Ability): string {
    return signed(modifier(this.sheet().abilities[ability]));
  }

  protected save(ability: Ability): string {
    return signed(saveBonus(this.sheet(), ability));
  }

  protected skillValue(skill: Skill): string {
    return signed(skillBonus(this.sheet(), skill));
  }

  protected skillLevel(skill: Skill): SkillLevel {
    return this.sheet().skills[skill] ?? 0;
  }

  protected setText(key: TextKey, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.change((s) => ({ ...s, [key]: value }));
  }

  /** Numbers are committed on change (not on every key), so typing a minus sign isn't undone. */
  protected setNumber(key: NumberKey, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value =
      key === 'level'
        ? Math.min(20, Math.max(1, Math.round(Number(input.value) || 1)))
        : Number(input.value) || 0;
    input.value = String(value);
    this.change((s) => ({ ...s, [key]: value }));
  }

  protected setAbility(ability: Ability, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value) || 0;
    this.change((s) => ({ ...s, abilities: { ...s.abilities, [ability]: value } }));
  }

  protected toggleSave(ability: Ability, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.change((s) => ({
      ...s,
      saves: ABILITIES.filter((a) => (a === ability ? checked : s.saves.includes(a))),
    }));
  }

  /** Each click goes none → proficient → expertise → none. */
  protected cycleSkill(skill: Skill): void {
    const next = ((this.skillLevel(skill) + 1) % 3) as SkillLevel;
    this.change((s) => {
      const skills = { ...s.skills };
      if (next === 0) {
        delete skills[skill];
      } else {
        skills[skill] = next;
      }
      return { ...s, skills };
    });
  }

  protected skillLevelLabel(skill: Skill): string {
    return ['Not proficient', 'Proficient', 'Expertise'][this.skillLevel(skill)];
  }

  protected setAttack(index: number, field: keyof Attack, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.change((s) => ({
      ...s,
      attacks: s.attacks.map((a, i) => (i === index ? { ...a, [field]: value } : a)),
    }));
  }

  protected addAttack(): void {
    this.change((s) => ({ ...s, attacks: [...s.attacks, { name: '', bonus: '', damage: '' }] }));
  }

  protected removeAttack(index: number): void {
    this.change((s) => ({ ...s, attacks: s.attacks.filter((_, i) => i !== index) }));
  }

  protected setFeature(change: EntryChange): void {
    this.change((s) => ({
      ...s,
      features: s.features.map((f, i): StatEntry =>
        i === change.index ? { ...f, [change.field]: change.value } : f,
      ),
    }));
  }

  protected addFeature(): void {
    this.change((s) => ({ ...s, features: [...s.features, { name: '', description: '' }] }));
  }

  protected removeFeature(index: number): void {
    this.change((s) => ({ ...s, features: s.features.filter((_, i) => i !== index) }));
  }

  private change(update: (sheet: CharacterSheet) => CharacterSheet): void {
    this.store.updateSheet(this.character().id, update);
  }
}

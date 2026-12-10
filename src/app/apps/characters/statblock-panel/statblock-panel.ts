import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CreatureService } from '../../../shared/creatures/creature.service';
import type { Ability, Movement, Statblock } from '../../../shared/creatures/statblock';
import { StatblockDetails } from '../../../shared/creatures/statblock-view/statblock-details/statblock-details';
import { statblockEdits } from '../../../shared/creatures/statblock-view/statblock-edits';
import type {
  StatblockNumberKey,
  StatblockTextKey,
} from '../../../shared/creatures/statblock-view/statblock-edits';
import { StatblockEditor } from '../../../shared/creatures/statblock-view/statblock-editor/statblock-editor';
import type {
  EntryKey,
  StatblockSection,
} from '../../../shared/creatures/statblock-view/statblock-editor/statblock-editor';
import type { EntryChange } from '../../../shared/creatures/statblock-view/statblock-entries/statblock-entries';
import { ConfirmService } from '../../../shared/ui/confirm-dialog/confirm.service';
import type { StatblockCharacter } from '../domain/model';
import { CharactersStore } from '../state/characters.store';

/** An NPC or enemy statblock: read it at the table, or edit it and save. */
@Component({
  selector: 'app-statblock-panel',
  imports: [StatblockDetails, StatblockEditor],
  templateUrl: './statblock-panel.html',
  styleUrl: './statblock-panel.css',
})
export class StatblockPanel {
  private readonly store = inject(CharactersStore);
  private readonly creatures = inject(CreatureService);
  private readonly confirm = inject(ConfirmService);

  readonly character = input.required<StatblockCharacter>();
  /** Opens straight in edit mode, e.g. for a statblock that was just made. */
  readonly startEditing = input(false);

  protected readonly sections: StatblockSection[] = [
    { key: 'traits', title: 'Traits' },
    { key: 'actions', title: 'Actions' },
  ];
  protected readonly draft = signal<Statblock | null>(null);
  protected readonly base = computed(() => {
    const id = this.character().baseCreature;
    return id ? this.creatures.findById(id) : undefined;
  });

  private readonly characterId = computed(() => this.character().id);

  constructor() {
    // Another character was picked: drop the draft of the previous one. Saving changes the character
    // but not its id, so that doesn't reopen the editor.
    effect(() => {
      this.characterId();
      const edit = this.startEditing();
      untracked(() => (edit ? this.edit() : this.draft.set(null)));
    });
  }

  protected edit(): void {
    this.draft.set(structuredClone(this.character().statblock));
  }

  protected save(): void {
    const draft = this.draft();
    if (draft) {
      this.store.setStatblock(this.character().id, draft);
    }
    this.draft.set(null);
  }

  protected cancel(): void {
    this.draft.set(null);
  }

  protected async resetToBase(): Promise<void> {
    const base = this.base();
    if (!base) {
      return;
    }
    const ok = await this.confirm.ask(
      `Replace this statblock with the standard ${base.label} statblock? The name is kept.`,
      'Reset',
    );
    if (ok) {
      const name = this.character().statblock.name;
      this.store.setStatblock(this.character().id, { ...structuredClone(base.statblock), name });
    }
  }

  protected setText(key: StatblockTextKey, value: string): void {
    this.change((d) => statblockEdits.text(d, key, value));
  }

  protected setNumber(key: StatblockNumberKey, value: string): void {
    this.change((d) => statblockEdits.number(d, key, value));
  }

  protected setSpeed(movement: Movement, value: string): void {
    this.change((d) => statblockEdits.speed(d, movement, value));
  }

  protected setAbility(ability: Ability, value: string): void {
    this.change((d) => statblockEdits.ability(d, ability, value));
  }

  protected setEntry(key: EntryKey, change: EntryChange): void {
    this.change((d) => statblockEdits.entry(d, key, change));
  }

  protected addEntry(key: EntryKey): void {
    this.change((d) => statblockEdits.addEntry(d, key));
  }

  protected removeEntry(key: EntryKey, index: number): void {
    this.change((d) => statblockEdits.removeEntry(d, key, index));
  }

  private change(update: (draft: Statblock) => Statblock): void {
    this.draft.update((d) => d && update(d));
  }
}

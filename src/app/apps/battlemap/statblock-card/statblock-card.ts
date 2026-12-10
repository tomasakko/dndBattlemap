import { Component, ElementRef, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { CreatureService } from '../../../shared/creatures/creature.service';
import { ConfirmService } from '../../../shared/ui/confirm-dialog/confirm.service';
import type { Combatant } from '../domain/model';
import { InitiativeService } from '../state/initiative.service';
import type { Ability, Movement, Statblock } from '../../../shared/creatures/statblock';
import type { EntryChange } from '../../../shared/creatures/statblock-view/statblock-entries/statblock-entries';
import { StatblockDetails } from '../../../shared/creatures/statblock-view/statblock-details/statblock-details';
import { StatblockEditor } from '../../../shared/creatures/statblock-view/statblock-editor/statblock-editor';
import type { EntryKey, StatblockSection } from '../../../shared/creatures/statblock-view/statblock-editor/statblock-editor';
import { statblockEdits } from '../../../shared/creatures/statblock-view/statblock-edits';
import type { StatblockNumberKey, StatblockTextKey } from '../../../shared/creatures/statblock-view/statblock-edits';


@Component({
  selector: 'app-statblock-card',
  imports: [StatblockDetails, StatblockEditor],
  templateUrl: './statblock-card.html',
  styleUrl: './statblock-card.css',
  host: {
    '(window:keydown.escape)': 'closed.emit()',
  },
})
export class StatblockCard {
  private readonly initiative = inject(InitiativeService);
  private readonly creatures = inject(CreatureService);
  private readonly confirm = inject(ConfirmService);
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('close');

  readonly combatant = input.required<Combatant>();
  readonly closed = output<void>();

  protected readonly sections: StatblockSection[] = [
    { key: 'traits', title: 'Traits' },
    { key: 'actions', title: 'Actions' },
  ];
  protected readonly editing = signal(false);
  protected readonly draft = signal<Statblock | null>(null);

  private readonly defaults = computed(() => this.creatures.findById(this.combatant().type)?.statblock);
  protected readonly customised = computed(() => !!this.combatant().stats);
  /** What is shown: the draft while editing, otherwise the DM's edited copy or the type's default. */
  protected readonly sizeAndType = computed(() => [this.stats()?.size, this.stats()?.type].filter(Boolean).join(' '));
  protected readonly stats = computed(() => this.draft() ?? this.combatant().stats ?? this.defaults() ?? null);

  constructor() {
    afterNextRender(() => this.closeButton()?.nativeElement.focus());
  }

  protected backdropClick(event: MouseEvent): void {
    if (!this.editing() && event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  protected startEdit(): void {
    const current = this.stats();
    if (current) {
      this.draft.set(structuredClone(current));
      this.editing.set(true);
    }
  }

  protected save(): void {
    const draft = this.draft();
    if (draft) {
      this.initiative.setStats(this.combatant().id, draft);
    }
    this.stopEditing();
  }

  protected stopEditing(): void {
    this.draft.set(null);
    this.editing.set(false);
  }

  protected async resetToDefault(): Promise<void> {
    if (await this.confirm.ask('Discard your changes and use the standard stats for this creature?', 'Discard')) {
      this.initiative.setStats(this.combatant().id, undefined);
      this.stopEditing();
    }
  }

  protected setText(key: StatblockTextKey, value: string): void {
    this.edit((d) => statblockEdits.text(d, key, value));
  }

  protected setNumber(key: StatblockNumberKey, value: string): void {
    this.edit((d) => statblockEdits.number(d, key, value));
  }

  protected setSpeed(movement: Movement, value: string): void {
    this.edit((d) => statblockEdits.speed(d, movement, value));
  }

  protected setAbility(ability: Ability, value: string): void {
    this.edit((d) => statblockEdits.ability(d, ability, value));
  }

  protected setEntry(key: EntryKey, change: EntryChange): void {
    this.edit((d) => statblockEdits.entry(d, key, change));
  }

  protected addEntry(key: EntryKey): void {
    this.edit((d) => statblockEdits.addEntry(d, key));
  }

  protected removeEntry(key: EntryKey, index: number): void {
    this.edit((d) => statblockEdits.removeEntry(d, key, index));
  }

  private edit(change: (draft: Statblock) => Statblock): void {
    this.draft.update((d) => d && change(d));
  }
}

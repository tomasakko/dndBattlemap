import { Component, computed, inject, output, signal } from '@angular/core';
import { CreatureService } from '../../../shared/creatures/creature.service';
import { blankStatblock } from '../../../shared/creatures/statblock-view/statblock-edits';
import type { CharacterKind } from '../domain/model';
import { blankSheet } from '../domain/sheet';
import { CharactersStore } from '../state/characters.store';

export interface CreatedCharacter {
  id: string;
  kind: CharacterKind;
}

/** Makes a new character: a full character sheet, or a statblock (blank or from the Monster Manual). */
@Component({
  selector: 'app-new-character',
  templateUrl: './new-character.html',
  styleUrl: './new-character.css',
})
export class NewCharacter {
  private readonly store = inject(CharactersStore);
  private readonly creatures = inject(CreatureService);

  readonly created = output<CreatedCharacter>();

  protected readonly creatureList = this.creatures.types;
  protected readonly creaturesLoading = this.creatures.loading;
  protected readonly creaturesError = this.creatures.error;
  protected readonly sheetName = signal('');
  protected readonly statblockName = signal('');
  protected readonly baseText = signal('');
  protected readonly base = computed(() => {
    const text = this.baseText().trim().toLowerCase();
    return text ? this.creatureList().find((c) => c.label.toLowerCase() === text) : undefined;
  });
  protected readonly baseUnknown = computed(
    () => !!this.baseText().trim() && !this.base() && !this.creaturesLoading(),
  );

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected createSheet(): void {
    const id = this.store.createSheet(blankSheet(this.sheetName().trim()));
    this.sheetName.set('');
    this.created.emit({ id, kind: 'sheet' });
  }

  protected createStatblock(): void {
    if (this.baseUnknown()) {
      return;
    }
    const base = this.base();
    const name = this.statblockName().trim() || base?.label || '';
    const statblock = base ? { ...structuredClone(base.statblock), name } : blankStatblock(name);
    const id = this.store.createStatblock(statblock, base?.id);
    this.statblockName.set('');
    this.baseText.set('');
    this.created.emit({ id, kind: 'statblock' });
  }
}

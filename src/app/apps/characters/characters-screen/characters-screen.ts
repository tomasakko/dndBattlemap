import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ConfirmService } from '../../../shared/ui/confirm-dialog/confirm.service';
import { Character, characterName, characterSummary } from '../domain/model';
import { NewCharacter } from '../new-character/new-character';
import { StatblockPanel } from '../statblock-panel/statblock-panel';
import { CharactersStore } from '../state/characters.store';

/** The Characters app: every character on the left, the selected one (or a new one) on the right. */
@Component({
  selector: 'app-characters-screen',
  imports: [NewCharacter, StatblockPanel],
  templateUrl: './characters-screen.html',
  styleUrl: './characters-screen.css',
})
export class CharactersScreen {
  private readonly store = inject(CharactersStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);

  private readonly selectedId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('id'))),
    {
      initialValue: null,
    },
  );
  protected readonly selected = computed(() => this.store.find(this.selectedId()) ?? null);
  /** A link to a character that no longer exists (deleted, or another project loaded). */
  protected readonly missing = computed(() => !!this.selectedId() && !this.selected());
  /** The statblock that was just made opens in edit mode. */
  protected readonly justCreated = signal<string | null>(null);
  protected readonly persistenceError = this.store.persistenceError;

  protected readonly query = signal('');
  protected readonly total = computed(() => this.store.characters().length);
  protected readonly list = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.store.characters().filter((c) => !q || characterName(c).toLowerCase().includes(q));
  });

  protected readonly name = characterName;
  protected readonly summary = characterSummary;

  protected select(character: Character): void {
    this.justCreated.set(null);
    void this.router.navigate(['/characters', character.id]);
  }

  protected startNew(): void {
    this.justCreated.set(null);
    void this.router.navigate(['/characters']);
  }

  protected created(id: string): void {
    this.query.set('');
    void this.router.navigate(['/characters', id]).then(() => this.justCreated.set(id));
  }

  protected async remove(character: Character): Promise<void> {
    if (
      await this.confirm.ask(`Delete ${characterName(character)}? This can't be undone.`, 'Delete')
    ) {
      this.store.remove(character.id);
      void this.router.navigate(['/characters']);
    }
  }

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}

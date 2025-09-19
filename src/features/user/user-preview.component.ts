import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { UserFeatStore } from './user.feat-store';

@Component({
  selector: 'user-preview',
  imports: [],
  template: `
   {{userName()}}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserPreviewComponent {
  private store = inject(UserFeatStore);

  public userId = input.required<string>();
  public userName = this.store.userNameById(this.userId);

  private __featchUser = effect(() => {
    this.store.fetchUserById(this.userId());
  });

  constructor() {
  }
}


/**
 * Featch Data on init
 * Add a method to refeatch the data
 */
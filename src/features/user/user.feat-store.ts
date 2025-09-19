import { signalStore, type, withState } from '@ngrx/signals';
import { withMethods, patchState, withComputed } from '@ngrx/signals';
import { inject, computed, Signal } from '@angular/core';
import { UserGlobalStore } from '../../data-access/user/user.global-store';
import { toObservable } from "@angular/core/rxjs-interop"
import { tap } from 'rxjs';

type PostListFeatState = {
  selectedPostId: string | null;
};

const initialState: PostListFeatState = {
  selectedPostId: null,
};

export const UserFeatStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => {
    const userGlobalStore = inject(UserGlobalStore);

    return {};
  }),
  withMethods((store) => {
    const userGlobalStore = inject(UserGlobalStore);

    return {
      fetchUserById: (id: string) => userGlobalStore.fetchUserById(id),
      userById: (id: string) => computed(() => userGlobalStore.entityMap()[id]),
      userNameById: (id: Signal<string>) =>
        computed(() => {
          const user = userGlobalStore.entityMap()[id()];
          return user ? `${user.firstName} ${user.lastName}` : 'loading...';
        }),
    };
  })
);

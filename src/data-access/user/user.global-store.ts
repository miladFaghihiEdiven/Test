import { signalStore, withState, withMethods, patchState, withComputed } from '@ngrx/signals';
import { User } from './user.model';
import { computed, inject, Signal } from '@angular/core';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  Observable,
  pipe,
  switchMap,
  tap,
} from 'rxjs';
import {
  withEntities,
  addEntities,
  addEntity,
  removeEntity,
  setAllEntities,
} from '@ngrx/signals/entities';
import { UserHttpService } from './user.http.service';

type UserGlobalState = {
};

const initialState: UserGlobalState = {
};

export const UserGlobalStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withEntities<User>(),
  withMethods((store) => {
    const http = inject(UserHttpService);

    const fetchUserById = async (id: string) => {
      const res = await firstValueFrom(http.user(id));
      patchState(store,  addEntity(res));
    }

    return {
      fetchUserById
    };
  })
);

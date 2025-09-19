import { signalStore, type, withHooks, withState } from '@ngrx/signals';
import { withMethods, patchState, withComputed } from '@ngrx/signals';
import { PostHttpService } from './post.http.service';
import { computed, inject } from '@angular/core';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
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
import { Post } from './post.model';
import { tapResponse } from '@ngrx/operators';
import { withFilterEntities } from '../../utils/store/with-filter-entities';

type PostSearchGlobalState = {
  query: string;
  total: number;
  skip: number;
  limit: number;
};

const initialState: PostSearchGlobalState = {
  query: '',
  total: 0,
  skip: 0,
  limit: 0,
};



export const PostSearchGlobalStore = signalStore(
  { providedIn: 'root' },
  withFilterEntities({
    caller: (params) => inject(PostHttpService).searchPosts(params),
    onSuccess: (res, store) => {
      console.log('res', res);
      patchState(store, setAllEntities(res.posts))
    },
    onError: (err) => console.log(err),
  }),
  withEntities<Post>(),
  // withMethods((store) => {
  //   const http = inject(PostHttpService);

  //   return {
  //     _search: rxMethod<string>(
  //       search({
  //         req: (query) => http.searchPosts({ query, skip: 0, limit: 10, select: ['title', 'userId'], sortBy: 'title', order: 'asc' }),
  //         onSuccess: (res, query) =>
  //           patchState(store, setAllEntities(res.posts), {
  //             query,
  //             total: res.total,
  //             skip: res.skip,
  //             limit: res.limit,
  //           }),
  //       })
  //     ),
  //   };
  // }),
  withHooks((store) => {
    return {
      onInit: () => {
        // store.
      },
    }
  })
)

// const store = inject(PostSearchGlobalStore);

// store



// export const PostSearchGlobalStore = signalStore(
//   { providedIn: 'root' },
//   withState(initialState),
//   withEntities<Post>(),
//   withComputed((store) => ({
//     hasSerachResult: computed(() => !!store.query().trim()),
//   })),
//   withMethods((store) => {
//     const http = inject(PostHttpService);
//     return {
//       // search: rxMethod<string>(
//       //   search({
//       //     req: (query) => http.searchPosts(query),
//       //     onSuccess: (res, query) =>
//       //       patchState(store, setAllEntities(res.posts), {
//       //         query,
//       //         total: res.total,
//       //         skip: res.skip,
//       //         limit: res.limit,
//       //       }),
//       //   })
//       // ),
//     };
//   }),
//   withHooks((store) => {
//     const http = inject(PostHttpService);
//     return {
//       onInit: () => {
//         http.searchPosts({ query: 'title', skip: 0, limit: 10, select: ['title', 'userId'], sortBy: 'title', order: 'asc' }).subscribe()
//       },
//     };
//   })
// );

function search<T>({
  debounce = 300,
  req,
  onSuccess,
  onFailure = () => {},
}: {
  debounce?: number;
  req: (query: string) => Observable<T>;
  onSuccess: (res: T, query: string) => void;
  onFailure?: (err: any, query: string) => void;
}) {
  return (source$: Observable<string>) => {
    return source$.pipe(
      debounceTime(debounce),
      distinctUntilChanged(),
      switchMap((query) =>
        req(query).pipe(
          tapResponse({
            next: (res) => onSuccess(res, query),
            error: (err) => onFailure(err, query),
          })
        )
      )
    );
  };
}

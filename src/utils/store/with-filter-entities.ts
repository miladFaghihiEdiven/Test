import { computed, EnvironmentInjector, inject, runInInjectionContext, Signal } from '@angular/core';
import { tapResponse } from '@ngrx/operators';
import {
  EmptyFeatureResult,
    patchState,
    SignalStoreFeature,
    signalStoreFeature,
    type,
    withComputed,
    withMethods,
    withState,
  } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { debounceTime, distinctUntilChanged, map, Observable, pipe, tap, switchMap } from 'rxjs';


type WithComputedStore = Parameters<Parameters<typeof withComputed>[0]>[0] & Record<string, Signal<unknown>>;
type WithMethodsStore = Parameters<Parameters<typeof withMethods>[0]>[0] & Record<string, Signal<unknown>>;

export type CallState = 'init' | 'loading' | 'loaded' | { error: string };

export interface FilterEntitiesParams {
  query: string;
  skip: number;
  limit: number;
  select: string[]; // The columns
  sortBy: string; // The column name to sort by
  order: 'asc' | 'desc';
}

export interface FilterEntitiesState extends FilterEntitiesParams {
  callState: CallState;
}

export type NamedFilterEntitiesState<TCollection extends string> = {
  [K in keyof FilterEntitiesState as `${TCollection}${Capitalize<K>}`]: FilterEntitiesState[K];
};

export type FilterEntitiesComputed = {
  loading: Signal<boolean>;
  loaded: Signal<boolean>;
  error: Signal<string | null>;
};

export type NamedFilterEntitiesComputed<TCollection extends string> = {
  [K in keyof FilterEntitiesComputed as `${TCollection}${Capitalize<K>}`]: FilterEntitiesComputed[K];
};


export type SetFilterEntitiesState<TCollection extends string | undefined> = TCollection extends string
  ? NamedFilterEntitiesState<TCollection>
  : FilterEntitiesState;

export interface FilterEntitiesConfig<TCollection extends string | undefined, TCallerResponce> {
  collection?: TCollection;
  caller: (params: FilterEntitiesParams) => Observable<TCallerResponce>;
  onSuccess?: (res: TCallerResponce, store: any) => void;
  onError?: (res: any, store: any) => void;
}

export function withFilterEntities<TCollection extends string, TCallerResponce>
  (config: FilterEntitiesConfig<TCollection, TCallerResponce> & Required<Pick<FilterEntitiesConfig<TCollection, TCallerResponce>, 'collection'>>) : SignalStoreFeature<
    EmptyFeatureResult,
    EmptyFeatureResult & {
      state: NamedFilterEntitiesState<TCollection>,
      computed: NamedFilterEntitiesComputed<TCollection>,
      methods: {
        updateSearchParams: (changes: Partial<FilterEntitiesState>) => void;
      }
    }>;
export function withFilterEntities<TCollection extends string, TCallerResponce>(config: FilterEntitiesConfig<TCollection, TCallerResponce>) : SignalStoreFeature<
  EmptyFeatureResult,
  EmptyFeatureResult & {
    state: FilterEntitiesState,
    computed: FilterEntitiesComputed,
    methods: {
      updateSearchParams: (changes: Partial<FilterEntitiesState>) => void;
    }
  }>;
// export function withFilterEntities() : SignalStoreFeature<
//   EmptyFeatureResult,
//   EmptyFeatureResult & {
//     state: FilterEntitiesState,
//     computed: FilterEntitiesComputed,
//   }>;

export function withFilterEntities<TCollection extends string, TCallerResponce>
(config: FilterEntitiesConfig<TCollection, TCallerResponce>): SignalStoreFeature  {

  const {
    callStateKey,
    queryStateKey,
    skipStateKey,
    limitStateKey,
    selectStateKey,
    sortByStateKey,
    orderStateKey,

    errorKey,
    loadedKey,
    loadingKey
  } = getCallStateKeys(config);

  return signalStoreFeature(
    withState({
      [callStateKey]: 'init',
      [queryStateKey]: '',
      [skipStateKey]: 0,
      [limitStateKey]: 30,
      [selectStateKey]: ['id', 'title', 'tags', 'reactions', 'userId'],
      [sortByStateKey]: 'title',
      [orderStateKey]: 'asc',
    }),
    withComputed((state: WithComputedStore) => {

      const callState = state[callStateKey] as Signal<CallState>;

      return {
        [loadingKey]: computed(() => callState() === 'loading'),
        [loadedKey]: computed(() => callState() === 'loaded'),
        [errorKey]: computed(() => {
          const v = callState();
          return typeof v === 'object' ? v.error : null;
        }),

        params: computed(() => ({
          query: state[queryStateKey](),
          skip: state[skipStateKey](),
          limit: state[limitStateKey](),
          select: state[selectStateKey](),
          sortBy: state[sortByStateKey](),
          order: state[orderStateKey]()
        }))
      }
    }),
    withMethods((store: WithMethodsStore) => {
      const environmentInjector = inject(EnvironmentInjector)
      return {
        updateSearchParams: rxMethod<Partial<FilterEntitiesState>>(
          pipe(
            debounceTime(300),
            map((changes) => ({...store['params'], ...changes } as FilterEntitiesParams)),
            distinctUntilChanged(),
            tap((params) => patchState(store, {...params, ...setLoading(config.collection) })),
            switchMap((params) =>
              runInInjectionContext(environmentInjector, () =>
                config.caller(params).pipe(
                  tapResponse({
                    next: (res: TCallerResponce) => {
                      patchState(store, setLoaded(config.collection)),
                      config.onSuccess?.(res, store);
                    },
                    error: (err) => {
                      patchState(store, setError(err, config.collection))
                      config.onError?.(err, store);
                    },
                  })
                )
              )
            )
          )
        )

        // updateSearchParams: (changes: Partial<FilterEntitiesState>) => {
        //   patchState(store, {...changes, ...setLoading(config.collection) });
        //   const params = { ...store['params'], ...changes } as FilterEntitiesParams;
        //   config.caller(params)
        // }
      }
    })
  );
}

export function setLoading<TCollection extends string | undefined = undefined>(collection?: TCollection)
: SetFilterEntitiesState<TCollection> {
  return collection
    ? { [`${collection}CallState`]: 'loading' } as SetFilterEntitiesState<TCollection>
    : { callState: 'loading' } as SetFilterEntitiesState<TCollection>;
}



export function setLoaded<TCollection extends string | undefined = undefined>(collection?: TCollection)
: SetFilterEntitiesState<TCollection>{
  return collection
    ? { [`${collection}CallState`]: 'loaded' } as SetFilterEntitiesState<TCollection>
    : { callState: 'loaded' } as SetFilterEntitiesState<TCollection>;
}


export function setError<TCollection extends string | undefined = undefined>(error: any, collection?: TCollection)
: SetFilterEntitiesState<TCollection> {
  return collection
    ? { [`${collection}CallState`]: { error: getErorMessage(error) } } as SetFilterEntitiesState<TCollection>
    : { callState: { error: getErorMessage(error) } } as SetFilterEntitiesState<TCollection>;
}


function getErorMessage(error: any): string {
  if (!error) {
    return '';
  }
  
  if (typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }

  return String(error);
}


function getCallStateKeys<TCollection extends string | undefined, TCallerResponce>(config?: FilterEntitiesConfig<TCollection, TCallerResponce>) {
  const collection = config?.collection;
  return {
    callStateKey: collection ? `${collection}CallState` : 'callState',
    queryStateKey: collection ? `${collection}Query` : 'query',
    skipStateKey: collection ? `${collection}Skip` : 'skip',
    limitStateKey: collection ? `${collection}Limit` : 'limit',
    selectStateKey: collection ? `${collection}Select` : 'select',
    sortByStateKey: collection ? `${collection}SortBy` : 'sortBy',
    orderStateKey: collection ? `${collection}Order` : 'order',

    loadingKey: collection ? `${collection}Loading` : 'loading',
    loadedKey: collection ? `${collection}Loaded` : 'loaded',
    errorKey: collection ? `${config.collection}Error` : 'error',
  };
}
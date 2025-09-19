import { signalStore, type, withState } from '@ngrx/signals';
import { withMethods, patchState, withComputed } from '@ngrx/signals';
import { inject, computed } from '@angular/core';
import { PostGlobalStore } from '../../data-access/post/post.global-store';
import { PostSearchGlobalStore } from '../../data-access/post/post-search.global.store';

type PostListFeatState = {
  selectedPostId: string | null;
};

const initialState: PostListFeatState = {
  selectedPostId: null,
};

export const PostListFeatlStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => {
    const postGlobalStore = inject(PostGlobalStore);
    const postSearchGlobalStore = inject(PostSearchGlobalStore);

    return {
      callState: postSearchGlobalStore.callState,
      posts: computed(() => {
        const posts = postSearchGlobalStore.entities();
        console.log('PostListFeatlStore posts', posts);
        return posts.map((post) => {
            return {
            id: post.id,
            title: post.title.length > 20 ? `${post.title.substring(0, 20)}...` : post.title,
            tags: post.tags.length > 1 ? `${post.tags[0]} (+${post.tags.length - 1} More)` : post.tags[0],
            likes: post.reactions.likes,
            userId: post.userId.toString(),
            };
        });

        // const hasSerachResult = postSearchGlobalStore.hasSerachResult();

        // const posts = hasSerachResult
        //   ? postSearchGlobalStore.entities()
        //   : postGlobalStore.postEntities();

        // return posts.map((post) => {
        //     return {
        //     id: post.id,
        //     title: post.title.length > 20 ? `${post.title.substring(0, 20)}...` : post.title,
        //     tags: post.tags.length > 1 ? `${post.tags[0]} (+${post.tags.length - 1} More)` : post.tags[0],
        //     likes: post.reactions.likes,
        //     userId: post.userId.toString(),
        //     };
        // });
      }),
    };
  }),
  withMethods((store) => {
    const postGlobalStore = inject(PostGlobalStore);
    const postSearchGlobalStore = inject(PostSearchGlobalStore);

    return {
      updateSearchParams: postSearchGlobalStore.updateSearchParams
      // loadAll: () => postGlobalStore.fetchAllPostes(),
      // serach: (query: string) => postSearchGlobalStore.search(query),
    };
  })
);

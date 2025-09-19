import { signalStore, type, withState } from '@ngrx/signals';
import { withMethods, patchState } from '@ngrx/signals';
import { PostHttpService } from './post.http.service';
import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { withEntities, addEntities,  addEntity, removeEntity } from '@ngrx/signals/entities';
import { Post } from './post.model';

type PostGlobalState = {};

const initialState: PostGlobalState = {
};

export const PostGlobalStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withEntities({entity: type<Post>(), collection: 'post'}),
  withMethods((store) => {
    const http = inject(PostHttpService);
    return {
      async fetchAllPostes() {
        const res = await firstValueFrom(http.allPosts());
        patchState(store, addEntities(res.posts, {collection: 'post'}));
      },
      async fetchPostById(id: string) {
        const res = await firstValueFrom(http.postById(id));
        patchState(store,  addEntity(res, {collection: 'post'}));
      },
      async addPost(body: { title: string; userId: number }) {
        const addRes = await firstValueFrom(http.add(body));
        const postRes = await firstValueFrom(http.postById(addRes.id.toString()));
        patchState(store,  addEntity(postRes, {collection: 'post'}));
      },
      async deletePost(id: string) {
        const deleteRes = await firstValueFrom(http.delete(id));
        if(deleteRes.isDeleted) {
          patchState(store,  removeEntity(deleteRes.id, {collection: 'post'}));
        }
      }
    };
  })
);

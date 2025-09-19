import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams, HttpParamsOptions } from '@angular/common/http';
import {
  PostListResponse,
  Post,
  SearchPostResponse,
  CommentResponse,
  AddPostResponse,
  DeletePostResponse,
  SerachPostRequest,
} from './post.model';

@Injectable({ providedIn: 'root' })
export class PostHttpService {
  private http = inject(HttpClient);

  public allPosts() {
    return this.http.get<PostListResponse>('https://dummyjson.com/posts');
  }

  public postById(id: string) {
    return this.http.get<Post>(`https://dummyjson.com/posts/${id}`);
  }

  public searchPosts(params: SerachPostRequest) {
    return this.http.get<SearchPostResponse>(
      `https://dummyjson.com/posts/search`,
      { params: toHttpParams(params) }
      
    );
  }

  public comments(postId: string) {
    return this.http.get<CommentResponse>(
      `https://dummyjson.com/posts/${postId}/comments`
    );
  }

  public add(body: { title: string; userId: number }) {
    return this.http.post<AddPostResponse>(
      'https://dummyjson.com/posts/add',
      body
    );
  }

  public delete(id: string) {
    return this.http.delete<DeletePostResponse>(
      'https://dummyjson.com/posts/1'
    );
  }
}


function toHttpParams(params: Record<string, any>): HttpParams {
  return new HttpParams({ fromObject: params });
}
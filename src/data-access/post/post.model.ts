export interface PostReactions {
  likes: number;
  dislikes: number;
}

export interface Post {
  id: number;
  title: string;
  body: string;
  tags: string[];
  reactions: PostReactions;
  views: number;
  userId: number;
}

export interface PostListResponse {
  posts: Post[];
  total: number;
  skip: number;
  limit: number;
}

export interface SerachPostRequest {
  query: string;
  skip: number;
  limit: number;
  select: string[]; // The columns
  sortBy: string; // The column name to sort by
  order: 'asc' | 'desc';
}

export interface SearchPostResponse {
  posts: Post[];
  total: number;
  skip: number;
  limit: number;
}

export interface CommentUser {
  id: number;
  username: string;
  fullName: string;
}

export interface Comment {
  id: number;
  body: string;
  postId: number;
  likes: number;
  user: CommentUser;
}

export interface CommentResponse {
  comments: Comment[];
  total: number;
  skip: number;
  limit: number;
}

export interface AddPostResponse {
  id: number;
  title: string;
  userId: number;
}

export interface DeletePostResponse extends Post {
  isDeleted: boolean;
  deletedOn: string; // ISO 8601 format for date-time
}

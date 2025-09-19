import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { UserListResponse, User } from './user.model';

@Injectable({ providedIn: 'root' })
export class UserHttpService {
  private http = inject(HttpClient);

  public allUsers() {
    return this.http.get<UserListResponse>('https://dummyjson.com/users');
  }

  public user(id: string) {
    return this.http.get<User>(`https://dummyjson.com/users/${id}`);
  }
}

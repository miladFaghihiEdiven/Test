import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PostListFeatlStore } from './post-list.feat-store';
import { UserPreviewComponent } from '../user/user-preview.component';
import { PostSearchGlobalStore } from '../../data-access/post/post-search.global.store';

@Component({
  selector: 'post-list',
  imports: [UserPreviewComponent, ReactiveFormsModule],
  template: `
   <h1>Post List</h1>

   <p>callState: {{store.callState()}}</p>
   
   <form [formGroup]="form">
     <label>
       Query:
       <input formControlName="query" type="text">
     </label>
     <br/>
     <label>
       Skip:
       <input formControlName="skip" type="number">
     </label>
     <br/>
     <label>
       Limit:
       <input formControlName="limit" type="number">
     </label>
     <br/>
     <div formGroupName="select">
      @for (option of selectOptions; track option) {
        <label>
          <input type="checkbox" [formControlName]="option">
          {{ option }}
        </label>
      }
     </div>
     <br/>
     <div>
        @for (option of sortByOptions; track option) {
          <label>
            <input type="radio" formControlName="sortBy" [value]="option">
            {{ option }}
          </label>
        }
     </div>
     <br/>
     <div>
       <label>
         <input type="radio" formControlName="order" value="asc"> Ascending
       </label>
       <label>
         <input type="radio" formControlName="order" value="desc"> Descending
       </label>
     </div>
   </form>

   <table>
    <tr>
      <th>id</th>
      <th>title</th>
      <th>tags</th>
      <th>likes</th>
      <th>auther</th>
    </tr>
    @for (post of store.posts(); track post.id) {
      <tr>
        <td>{{post.id}}</td>
        <td>{{post.title}}</td>
        <td>{{post.tags}}</td>
        <td>{{post.likes}}</td>
        <td><user-preview [userId]="post.userId"/></td>
      </tr>
    } @empty {
      <tr>
        <td colSpan="6">No Record</td>
       </tr>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostListComponent {
  readonly store = inject(PostListFeatlStore);
  // readonly store = inject(PostSearchGlobalStore);

  form: FormGroup;
  selectOptions = ['title', 'id', 'body', 'tags', 'reactions', 'views', 'userId'];
  sortByOptions = ['title', 'id', 'views'];

  constructor(private fb: FormBuilder) {

    effect(() => {
      console.log('store', this.store.posts());
    });

    this.form = this.fb.group({
      query: '',
      skip: 0,
      limit: 30,
      select: this.fb.group(
        this.selectOptions.reduce((acc, option) => ({ ...acc, [option]: false }), {})
      ),
      sortBy: 'title',
      order: 'asc'
    });

    this.form.valueChanges.subscribe((value) => {
      const select = Object.keys(value.select).filter(key => value.select[key]);
      console.log({ ...value, select })
      this.store.updateSearchParams({ ...value, select });
    });
  }
}

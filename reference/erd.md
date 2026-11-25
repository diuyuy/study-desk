# Tables

## 1. words

| 필드             | 타입        | 제약 조건                                     |
| ---------------- | ----------- | --------------------------------------------- |
| id               | uuid        | PK, default: `gen_random_uuid()`              |
| user_id          | text        | FK( > user.id), not null, onDelete: "cascade" |
| term             | text        | not null                                      |
| pronunciation    | text        |                                               |
| meaning          | text        | not null                                      |
| note             | jsonb       |                                               |
| tags             | text[]      |                                               |
| created_at       | timestamptz | not null, default: `now()`                    |
| updated_at       | timestamptz | not null, default: `now()`                    |
| last_reviewed_at | timestamptz |                                               |

**Indexes:**

- index(user_id, term)
- index(user_id, tags) using btree_gin
- index(user_id, created_at)
- index(user_id, updated_at)

## 2. folders

| 필드             | 타입        | 제약 조건                                     |
| ---------------- | ----------- | --------------------------------------------- |
| id               | uuid        | PK, default: `gen_random_uuid()`              |
| user_id          | text        | FK( > user.id), not null, onDelete: "cascade" |
| parent_folder_id | uuid        | FK( > folders.id), onDelete: "cascade"        |
| name             | text        | not null                                      |
| created_at       | timestamptz | not null, default: `now()`                    |
| updated_at       | timestamptz | not null, default: `now()`                    |

**Indexes:**

- index(user_id, parent_folder_id)
- index(user_id, parent_folder_id, name)

## 3. notes

| 필드       | 타입        | 제약 조건                                     |
| ---------- | ----------- | --------------------------------------------- |
| id         | uuid        | PK, default: `gen_random_uuid()`              |
| user_id    | text        | FK( > user.id), not null, onDelete: "cascade" |
| folder_id  | uuid        | FK( > folders.id), onDelete: "cascade"        |
| title      | text        | not null                                      |
| content    | jsonb       | not null                                      |
| created_at | timestamptz | not null, default: `now()`                    |
| updated_at | timestamptz | not null, default: `now()`                    |

**Indexes:**

- index(user_id, folder_id)
- index(user_id, title) + using btree_gin
- index(user_id, created_at)
- index(user_id, updated_at)

## 4. todos

| 필드        | 타입        | 제약 조건                                     |
| ----------- | ----------- | --------------------------------------------- |
| id          | uuid        | PK, default: `gen_random_uuid()`              |
| user_id     | text        | FK( > user.id), not null, onDelete: "cascade" |
| title       | text        | not null                                      |
| description | text        |                                               |
| state       | todo_state  | not null, default: `todo_state.TODO`          |
| created_at  | timestamptz | not null, default: `now()`                    |
| updated_at  | timestamptz | not null, default: `now()`                    |
| position    | text        | not null, comment: " Use fractional-indexing" |

**Indexes:**

- index(user_id, state, position)

## Enums

### 1. todo_state

- "TODO"
- "PROGRESS"
- "COMPLETE"

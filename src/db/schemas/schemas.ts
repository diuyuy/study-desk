import {
  type AnyPgColumn,
  boolean,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const todoState = pgEnum("todo_state", ["TODO", "PROGRESS", "COMPLETE"]);

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const words = pgTable(
  "words",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    term: text("term").notNull(),
    pronunciation: text("pronunciation"),
    meaning: text("meaning").notNull(),
    note: jsonb("note"),
    tags: text("tags").array(),
    inBasket: boolean("in_basket").default(false).notNull(),
    ...timestamps(),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
  },
  (table) => [
    index("words_user_id_term_idx").on(table.userId, table.term),
    // The scalar text column in this GIN index requires btree_gin.
    index("words_user_id_tags_idx").using("gin", table.userId, table.tags),
    index("words_user_id_created_at_idx").on(table.userId, table.createdAt),
    index("words_user_id_updated_at_idx").on(table.userId, table.updatedAt),
    index("words_user_id_in_basket_idx").on(table.userId, table.inBasket),
  ],
);

export const folders = pgTable(
  "folders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    parentFolderId: uuid("parent_folder_id").references(
      (): AnyPgColumn => folders.id,
      { onDelete: "cascade" },
    ),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (table) => [
    index("folders_user_id_parent_folder_id_idx").on(
      table.userId,
      table.parentFolderId,
    ),
    index("folders_user_id_parent_folder_id_name_idx").on(
      table.userId,
      table.parentFolderId,
      table.name,
    ),
  ],
);

export const notes = pgTable(
  "notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folders.id, {
      onDelete: "cascade",
    }),
    title: text("title").notNull(),
    content: jsonb("content").notNull(),
    inBasket: boolean("in_basket").default(false).notNull(),
    ...timestamps(),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
  },
  (table) => [
    index("notes_user_id_folder_id_idx").on(table.userId, table.folderId),
    // Requires btree_gin (user_id) and pg_trgm (title partial-match search).
    index("notes_user_id_title_idx").using(
      "gin",
      table.userId,
      table.title.op("gin_trgm_ops"),
    ),
    index("notes_user_id_created_at_idx").on(table.userId, table.createdAt),
    index("notes_user_id_updated_at_idx").on(table.userId, table.updatedAt),
    index("notes_user_id_in_basket_idx").on(table.userId, table.inBasket),
  ],
);

export const todos = pgTable(
  "todos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    state: todoState("state").default("TODO").notNull(),
    ...timestamps(),
    // Stores a fractional-indexing sort key.
    position: text("position").notNull(),
  },
  (table) => [
    index("todos_user_id_state_position_idx").on(
      table.userId,
      table.state,
      table.position,
    ),
  ],
);

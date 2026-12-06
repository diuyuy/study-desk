import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { REVIEW_GRADES } from "../../shared/utils/sm2";
import { user } from "./auth-schema";

export const todoState = pgEnum("todo_state", ["TODO", "PROGRESS", "COMPLETE"]);

// SM-2 의 q 값 매핑: AGAIN=1, HARD=3, GOOD=4, EASY=5
export const reviewGrade = pgEnum("review_grade", REVIEW_GRADES);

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
    note: text("note"),
    tags: text("tags").array(),
    inBasket: boolean("in_basket").default(false).notNull(),
    ...timestamps(),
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

// 단어별 SM-2 복습 상태. 첫 복습 때 upsert 로 생성되며, 행이 없으면 새 단어로 취급한다.
// 다음 복습일은 저장하지 않고, 조회 시 (경과 일수 / intervalDays) 로 우선순위만 계산한다.
export const wordReviewStates = pgTable(
  "word_review_states",
  {
    wordId: uuid("word_id")
      .primaryKey()
      .references(() => words.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    easeFactor: real("ease_factor").default(2.5).notNull(),
    intervalDays: real("interval_days").default(0).notNull(),
    // 연속으로 성공한 횟수. 실패하면 0 으로 초기화된다.
    repetitions: integer("repetitions").default(0).notNull(),
    lapses: integer("lapses").default(0).notNull(),
    reviewCount: integer("review_count").default(0).notNull(),
    lastGrade: reviewGrade("last_grade"),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    index("word_review_states_user_id_last_reviewed_at_idx").on(
      table.userId,
      table.lastReviewedAt,
    ),
  ],
);

// 복습 1회마다 쌓이는 기록. 통계나 추후 알고리즘(FSRS 등) 전환에 사용한다.
export const wordReviewLogs = pgTable(
  "word_review_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    wordId: uuid("word_id")
      .notNull()
      .references(() => words.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    grade: reviewGrade("grade").notNull(),
    easeFactorBefore: real("ease_factor_before").notNull(),
    easeFactorAfter: real("ease_factor_after").notNull(),
    intervalDaysBefore: real("interval_days_before").notNull(),
    intervalDaysAfter: real("interval_days_after").notNull(),
    // 직전 복습 이후 경과 일수. 첫 복습이면 null.
    elapsedDays: real("elapsed_days"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("word_review_logs_user_id_reviewed_at_idx").on(
      table.userId,
      table.reviewedAt,
    ),
    index("word_review_logs_word_id_reviewed_at_idx").on(
      table.wordId,
      table.reviewedAt,
    ),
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

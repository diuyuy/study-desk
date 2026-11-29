import { noteGuard } from "@/server/features/notes/guards/note.guard";
import { wordGuard } from "@/server/features/words/guards/word.guard";

export function reviewGuard(target: "note" | "word") {
  return target === "note" ? noteGuard : wordGuard;
}

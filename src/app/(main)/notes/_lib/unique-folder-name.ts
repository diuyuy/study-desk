import { hasChildFolder } from "./move-entry";
import type { NoteEntry } from "./note-tree";

const NEW_FOLDER_NAME = "새 폴더";

/** "새 폴더", "새 폴더 2", "새 폴더 3" … 중 `siblings` 에 아직 없는 첫 이름 */
export function uniqueFolderName(siblings: NoteEntry[]) {
  let name = NEW_FOLDER_NAME;
  for (let n = 2; hasChildFolder(siblings, name); n++) {
    name = `${NEW_FOLDER_NAME} ${n}`;
  }
  return name;
}

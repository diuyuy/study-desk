"use client";

import { useSearchParams } from "next/navigation";
import { MOCK_WORDS } from "@/app/(main)/words/_components/mock-words";
import { Cards } from "./cards";

export function WordSession() {
  const ids = useSearchParams().get("ids") ?? "";
  const deck = [...new Set(ids.split(","))].flatMap(
    (id) => MOCK_WORDS.find((word) => word.id === id) ?? [],
  );
  return <Cards key={ids} deck={deck} />;
}

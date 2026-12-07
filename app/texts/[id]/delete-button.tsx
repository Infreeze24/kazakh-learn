"use client";

import { removeText } from "../actions";

export function DeleteButton({ id }: { id: string }) {
  return (
    <form
      action={removeText}
      onSubmit={(event) => {
        // Спрашиваем ещё раз: удаление нельзя отменить
        if (!confirm("Удалить текст и все слова из него? Это нельзя отменить.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-sm text-danger underline">
        Удалить текст
      </button>
    </form>
  );
}

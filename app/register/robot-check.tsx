"use client";

import { useState } from "react";
import { solveTask } from "@/lib/robot-task";
import { getRobotTask } from "./actions";

/** Галочка «Я не робот»: браузер около секунды решает задачу сервера. */
export function RobotCheck() {
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [answer, setAnswer] = useState("");

  async function start() {
    if (status === "working" || status === "done") return;
    setStatus("working");
    try {
      setAnswer(await solveTask(await getRobotTask()));
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label className="choice cursor-pointer" data-sound="off">
        <input
          type="checkbox"
          checked={status === "done" || status === "working"}
          onChange={start}
          className="h-5 w-5 accent-(--accent)"
        />
        <span aria-live="polite">
          {status === "working" ? "Проверяю…" : status === "done" ? "Проверка пройдена" : "Я не робот"}
        </span>
      </label>
      {status === "error" && (
        <p className="text-xs text-danger">Проверка не загрузилась. Нажми ещё раз.</p>
      )}
      <input type="hidden" name="robot" value={answer} />
    </div>
  );
}

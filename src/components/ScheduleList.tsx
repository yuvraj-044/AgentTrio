import { CalendarDays, Clock } from "lucide-react";
import { formatIsoDateDisplay } from "@/lib/planning/dates";
import type { ScheduleItem, TaskBreakdown } from "@/lib/planning/schemas";

interface ScheduleListProps {
  schedule: ScheduleItem[];
  taskBreakdown: TaskBreakdown;
}

export function ScheduleList({ schedule, taskBreakdown }: ScheduleListProps) {
  const taskById = new Map(taskBreakdown.tasks.map((task) => [task.id, task]));

  const sortedSchedule = [...schedule].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    if (a.time && b.time) {
      return a.time.localeCompare(b.time);
    }
    if (a.time && !b.time) {
      return -1;
    }
    if (!a.time && b.time) {
      return 1;
    }
    return a.title.localeCompare(b.title);
  });

  return (
    <section
      aria-labelledby="schedule-heading"
      className="rounded-2xl border-2 border-[#24231F] bg-[#FAF7F0] p-6 shadow-[6px_6px_0px_#24231F]"
    >
      <div className="border-b border-[#A7A99A]/60 pb-4">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#24231F]/70">
          Mastermind + Workhorse // Timeline
        </p>
        <h2 id="schedule-heading" className="mt-1 text-2xl font-bold tracking-tight">
          Execution Schedule
        </h2>
      </div>

      <ol className="mt-5 space-y-3" aria-label="Event schedule">
        {sortedSchedule.map((item, idx) => {
          const linkedTask = item.taskId ? taskById.get(item.taskId) : undefined;
          return (
            <li
              key={`${item.date}-${item.title}-${idx}`}
              className="rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#24231F]">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#24231F] bg-[#D9F36A] px-2.5 py-1 font-mono">
                    <CalendarDays size={13} aria-hidden="true" />
                    {formatIsoDateDisplay(item.date)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#A7A99A] bg-[#FAF7F0] px-2.5 py-1 font-mono text-[#24231F]/80">
                    <Clock size={13} aria-hidden="true" />
                    {item.time ?? "Flexible"}
                  </span>
                </div>

                {linkedTask && (
                  <span className="rounded-md border border-[#24231F] bg-[#24231F] px-2 py-0.5 font-mono text-[11px] uppercase text-[#F4F0E6]">
                    {linkedTask.priority} priority
                  </span>
                )}
              </div>

              <h3 className="mt-2.5 text-base font-bold text-[#24231F]">{item.title}</h3>
              <p className="mt-1 text-sm leading-6 text-[#24231F]/85">{item.description}</p>

              {linkedTask && (
                <div className="mt-3 rounded-lg border border-[#A7A99A]/70 bg-[#FAF7F0] p-3 text-xs text-[#24231F]/80">
                  <p>
                    <span className="font-semibold text-[#24231F]">Instructions:</span>{" "}
                    {linkedTask.instructions}
                  </p>
                  {linkedTask.dependsOn.length > 0 && (
                    <p className="mt-1 font-mono text-[11px]">
                      Depends on: {linkedTask.dependsOn.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <details className="mt-6 rounded-xl border border-[#24231F] bg-[#F4F0E6] p-4">
        <summary className="cursor-pointer font-mono text-xs font-bold uppercase tracking-wider text-[#24231F]">
          View Mastermind Task Breakdown ({taskBreakdown.tasks.length} tasks)
        </summary>
        <ul className="mt-3 space-y-2.5">
          {taskBreakdown.tasks.map((task) => (
            <li
              key={task.id}
              className="rounded-lg border border-[#A7A99A] bg-[#FAF7F0] p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#24231F]">
                  {task.title}{" "}
                  <span className="font-mono font-normal text-[#24231F]/65">({task.id})</span>
                </span>
                <span className="font-mono text-[#24231F]/75">
                  Due {formatIsoDateDisplay(task.dueDate)} · {task.priority}
                </span>
              </div>
              <p className="mt-1 text-[#24231F]/80">{task.description}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

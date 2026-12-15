"use client";

import { useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { TaskRequestCard } from "./TaskRequestCard";
import { homeCategories } from "@/data/homeServices";
import { prefillRequest } from "@/lib/hbEvents";

/** "What do you need help with?": category buttons, task cards and the task preview. */
export function ServiceExplorer() {
  const [catIndex, setCatIndex] = useState(0);
  const [taskIndex, setTaskIndex] = useState(0);
  const cat = homeCategories[catIndex];
  const task = cat.tasks[taskIndex] ?? cat.tasks[0];
  const { customer } = useAuth();
  // Signed-in customers fill in when / who / where right here in the card.
  const [asking, setAsking] = useState(false);

  return (
    <>
      <div className="category-tabs" role="tablist" aria-label="Categories">
        {homeCategories.map((c, i) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={i === catIndex}
            className={`cat-tab${i === catIndex ? " active" : ""}`}
            onClick={() => {
              setCatIndex(i);
              setTaskIndex(0);
              setAsking(false);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="explorer-layout">
        <div className="task-pills-wrap">
          <div className="task-pills">
            {cat.tasks.map((t, i) => (
              <button
                key={t.title}
                type="button"
                aria-pressed={i === taskIndex}
                className={`task-pill${i === taskIndex ? " active" : ""}`}
                onClick={() => {
                  setTaskIndex(i);
                  setAsking(false);
                }}
              >
                <span className="task-pill-title">
                  {t.title} <span>→</span>
                </span>
                <span className="task-pill-sub">{t.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {task && (
          <aside className="task-preview" aria-live="polite">
            <div className="eyebrow">
              {cat.label}
              {task.comingSoon && <span className="soon-tag">Coming soon</span>}
            </div>
            <h3 id="prev-title" style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", marginTop: 6 }}>
              {task.title}
            </h3>
            {asking && customer ? (
              <>
                {task.comingSoon && (
                  <p className="soon-note">This task is coming soon. Send your request and we&apos;ll get back to you.</p>
                )}
                <TaskRequestCard key={task.title} task={task} onClose={() => setAsking(false)} />
              </>
            ) : (
              <>
                <p className="muted" id="prev-desc">
                  {task.desc}
                </p>
                <div className="preview-meta">
                  {task.duration && <span className="meta-chip">{task.duration}</span>}
                  <span className="meta-chip">{task.price}</span>
                  <span className="meta-chip">📸 Start + Finish Photos</span>
                </div>
                <ul className="preview-list">
                  {task.checks.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                {task.comingSoon && (
                  <p className="soon-note">This task is coming soon. Drop us a message and we&apos;ll get back to you.</p>
                )}
                <a
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                  href="#request"
                  onClick={(e) => {
                    // Signed-in customers: ask the few extra details right here.
                    if (customer && task.taskId) {
                      e.preventDefault();
                      setAsking(true);
                      return;
                    }
                    // New visitors: the full form below, with this task already chosen.
                    prefillRequest({ category: cat.key, task: task.taskSlug, details: task.taskSlug ? "" : `Interested in: ${task.title} (${task.price}). ` });
                  }}
                >
                  Request this task ↗
                </a>
              </>
            )}
          </aside>
        )}
      </div>
    </>
  );
}

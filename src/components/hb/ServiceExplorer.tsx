"use client";

import { useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { TaskRequestCard } from "./TaskRequestCard";
import { homeCategories } from "@/data/homeServices";
import { prefillRequest } from "@/lib/hbEvents";
import { useT } from "@/i18n/client";
import { CurrencyPicker, PriceEstimate } from "@/components/Currency";
import { priceLabel } from "@/data/price";

/** "What do you need help with?": category buttons, task cards and the task preview. */
export function ServiceExplorer() {
  const t = useT();
  const [catIndex, setCatIndex] = useState(0);
  const [taskIndex, setTaskIndex] = useState(0);
  const cat = homeCategories[catIndex];
  const task = cat.tasks[taskIndex] ?? cat.tasks[0];
  const { customer } = useAuth();
  // Signed-in customers fill in when / who / where right here in the card.
  const [asking, setAsking] = useState(false);
  const hasPrice = !!task && task.source.priceType !== "quote" && task.source.price !== undefined;
  const priceText = !task ? "" : hasPrice ? t("extra_home.est", { p: priceLabel(task.source, t) }) : priceLabel(task.source, t);

  return (
    <>
      <div className="category-tabs" role="tablist" aria-label={t("components_hb_serviceexplorer.001")}>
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
            {cat.tasks.map((x, i) => (
              <button
                key={x.title}
                type="button"
                aria-pressed={i === taskIndex}
                className={`task-pill${i === taskIndex ? " active" : ""}`}
                onClick={() => {
                  setTaskIndex(i);
                  setAsking(false);
                }}
              >
                <span className="task-pill-title">
                  {x.title} <span>→</span>
                </span>
                <span className="task-pill-sub">{x.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {task && (
          <aside className="task-preview" aria-live="polite">
            <div className="eyebrow">
              {cat.label}
              {task.comingSoon && <span className="soon-tag">{t("components_comingsoon.001")}</span>}
            </div>
            <h3 id="prev-title" style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", marginTop: 6 }}>
              {task.title}
            </h3>
            {asking && customer ? (
              <>
                {task.comingSoon && (
                  <p className="soon-note">{t("components_hb_serviceexplorer.002")}</p>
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
                  {/* Sample price in LKR; another currency adds an estimate in the same row. */}
                  <span className="price-group">
                    <span className="meta-chip">{priceText}</span>
                    {hasPrice && (
                      <>
                        <CurrencyPicker id="currency-task" className="currency-pick-inline" />
                        <PriceEstimate lkr={task.source.price} bare className="meta-est" />
                      </>
                    )}
                  </span>
                  <span className="meta-chip">{t("extra_home.photos")}</span>
                </div>
                <ul className="preview-list">
                  {task.checks.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                {task.comingSoon && (
                  <p className="soon-note">{t("components_comingsoon.002")}</p>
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
                    prefillRequest({ category: cat.key, task: task.taskSlug, details: task.taskSlug ? "" : `Interested in: ${task.title} (${priceText}). ` });
                  }}
                >
                  {t("components_hb_serviceexplorer.004")}
                </a>
              </>
            )}
          </aside>
        )}
      </div>
    </>
  );
}

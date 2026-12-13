"use client";

import { type KeyboardEvent, useState } from "react";
import { capabilities } from "@/data/site";
import { ArrowLink } from "@/components/arrow-link";
import { ArrowRight } from "@/components/icons";

export function CapabilityExplorer() {
  const [selection, setSelection] = useState<{
    index: number;
    direction?: "forward" | "back";
  }>({ index: 0 });
  const active = capabilities[selection.index];

  // Centre the selected pill within its own scroll port. Scrolling the whole
  // document would pull a reader away from the content they are comparing.
  const select = (index: number, tab: HTMLButtonElement) => {
    if (index !== selection.index) {
      setSelection({ index, direction: index > selection.index ? "forward" : "back" });
    }
    const rail = tab.parentElement;
    if (!rail || rail.scrollWidth <= rail.clientWidth) return;
    const item = tab.getBoundingClientRect();
    const bounds = rail.getBoundingClientRect();
    rail.scrollBy({
      left: item.left - bounds.left + (item.width - bounds.width) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  const selectFromKeyboard = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = capabilities.length - 1;
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? lastIndex
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? index === lastIndex ? 0 : index + 1
          : event.key === "ArrowLeft" || event.key === "ArrowUp"
            ? index === 0 ? lastIndex : index - 1
            : null;

    if (nextIndex === null) return;
    event.preventDefault();
    const next = event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>("[role='tab']")
      .item(nextIndex);
    if (!next) return;
    next.focus({ preventScroll: true });
    select(nextIndex, next);
  };

  if (!active) return null;

  return (
    <div className="capability-explorer">
      <div className="capability-explorer__nav" role="tablist" aria-label="Advisory capabilities">
        {capabilities.map((capability, index) => (
          <button
            type="button"
            key={capability.id}
            role="tab"
            id={`tab-${capability.id}`}
            aria-controls="capability-panel"
            aria-selected={active.id === capability.id}
            tabIndex={active.id === capability.id ? 0 : -1}
            onClick={(event) => select(index, event.currentTarget)}
            onKeyDown={(event) => selectFromKeyboard(event, index)}
          >
            <span>{capability.index}</span>
            <strong>{capability.title}</strong>
            <ArrowRight />
          </button>
        ))}
      </div>

      <div className="capability-explorer__panel-wrap">
        <div
          className="capability-explorer__panel"
          key={active.id}
          data-direction={selection.direction}
          role="tabpanel"
          id="capability-panel"
          aria-labelledby={`tab-${active.id}`}
        >
          <p className="capability-explorer__number">{active.index}</p>
          <h3>
            <ArrowLink className="arrow-link--light" href={`/expertise/#${active.id}`}>{active.title}</ArrowLink>
          </h3>
          <p className="capability-explorer__short">{active.short}</p>
          <p>{active.statement}</p>
          <div className="capability-explorer__detail">
            <div>
              <h4>Questions we help answer</h4>
              <ul>
                {active.questions.map((question) => <li key={question}>{question}</li>)}
              </ul>
            </div>
            <div>
              <h4>Typical outputs</h4>
              <ul>
                {active.deliverables.map((deliverable) => <li key={deliverable}>{deliverable}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

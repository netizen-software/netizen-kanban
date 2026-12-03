import "./style/theme.css";
import "./style/app.css";

import { createIcons, icons } from "lucide";
import type { BoardState, Card, CardLabel, Column } from "../shared/types";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Application root was not found");
}

const root = app;
const storageKey = "netizen-kanban-board";

function createDefaultState(): BoardState {
  return {
    columns: ["To Do", "In Progress", "Completed"].map((title) => ({
      id: crypto.randomUUID(),
      title,
      cards: [],
    })),
    labels: [],
  };
}

function loadState(): BoardState {
  const stored = localStorage.getItem(storageKey);

  if (!stored) return createDefaultState();

  try {
    const storedState = JSON.parse(stored) as BoardState;
    const names = ["To Do", "In Progress", "Completed"];

    const columns = names.map((title, index) => {
      const matching = storedState.columns?.find(
        (column) => column.title === title,
      );
      const fallback = storedState.columns?.[index];
      return {
        id: matching?.id ?? fallback?.id ?? crypto.randomUUID(),
        title,
        cards: matching?.cards ?? fallback?.cards ?? [],
      };
    });

    return {
      columns,
      labels: storedState.labels ?? [],
    };
  } catch {
    return createDefaultState();
  }
}

const state = loadState();
let openLabelCardId: string | null = null;

function save(): void {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function escapeHtml(value: string): string {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function findCard(cardId: string): { column: Column; card: Card } | undefined {
  for (const column of state.columns) {
    const card = column.cards.find((item) => item.id === cardId);
    if (card) return { column, card };
  }
  return undefined;
}

function cardCount(): number {
  return state.columns.reduce(
    (count, column) => count + column.cards.length,
    0,
  );
}

function renderLabelMenu(card: Card): string {
  return `
    <div class="label-menu" role="dialog" aria-label="Card labels">
      <div class="label-menu-header">
        <span>Labels</span>
        <button class="menu-close" type="button" aria-label="Close labels"><i data-lucide="x"></i></button>
      </div>
      <div class="label-options">
        ${state.labels
          .map(
            (label) => `
              <div class="label-option-row${card.labelIds.includes(label.id) ? " selected" : ""}">
                <button class="label-option" type="button" data-card-id="${card.id}" data-label-id="${label.id}">
                  <span class="label-swatch" style="background:${label.color}"></span>
                  <span class="label-name">${escapeHtml(label.name)}</span>
                  <i data-lucide="${card.labelIds.includes(label.id) ? "check" : "plus"}" class="label-check"></i>
                </button>
                <button class="delete-label" type="button" data-label-id="${label.id}" aria-label="Delete ${escapeHtml(label.name)} label" title="Delete label">
                  <i data-lucide="trash-2"></i>
                </button>
              </div>
            `,
          )
          .join("")}
      </div>
      <form class="new-label-form" data-card-id="${card.id}">
        <input class="new-label-name" name="name" placeholder="New label" aria-label="New label name" required />
        <div class="new-label-palette" role="radiogroup" aria-label="New label color">
          ${["#b8d45c", "#74b9ff", "#d6a64d", "#d58a94", "#a78bfa", "#d8ded7"]
            .map(
              (color, index) =>
                `<button class="label-color-swatch${index === 0 ? " selected" : ""}" type="button" data-color="${color}" style="background:${color}" aria-label="Label color ${color}"></button>`,
            )
            .join("")}
        </div>
        <input type="hidden" name="color" value="#b8d45c" />
        <button type="submit" aria-label="Add label"><i data-lucide="plus"></i></button>
      </form>
    </div>
  `;
}

function render(): void {
  root.innerHTML = `
    <main class="app-shell">
      <header class="topbar">
        <div class="identity">
          <span class="brand">NETIZEN KANBAN</span>
          <span class="board-name">Project board</span>
        </div>
        <div class="toolbar" aria-label="Board commands">
          <button class="icon-button" id="reset-board" type="button" aria-label="Reset board" title="Reset board">
            <i data-lucide="rotate-ccw"></i>
          </button>
        </div>
      </header>

      <section class="board-workspace">
        <div class="board" aria-label="Kanban board">
          ${state.columns
            .map(
              (column) => `
                <article class="column" data-column-id="${column.id}">
                  <header class="column-header">
                    <div class="column-heading">
                      <span class="column-accent"></span>
                      <h2 class="column-title">${escapeHtml(column.title)}</h2>
                    </div>
                  </header>
                  <div class="card-list" data-column-id="${column.id}">
                    ${column.cards
                      .map((card) => {
                        const labels = card.labelIds
                          .map((id) =>
                            state.labels.find((label) => label.id === id),
                          )
                          .filter((label): label is CardLabel =>
                            Boolean(label),
                          );

                        return `
                          <article class="card" data-card-id="${card.id}">
                            <div class="drag-grip" draggable="true" data-card-id="${card.id}" title="Drag card"><i data-lucide="grip-vertical"></i></div>
                            <input class="card-title" value="${escapeHtml(card.title)}" data-card-id="${card.id}" aria-label="Card title" />
                            <textarea class="card-description" data-card-id="${card.id}" aria-label="Card description" rows="3" placeholder="Add a description">${escapeHtml(card.description)}</textarea>
                            <div class="card-labels">
                              ${labels
                                .map(
                                  (label) =>
                                    `<button class="card-label" type="button" data-card-id="${card.id}" style="background:${label.color}" title="Manage ${escapeHtml(label.name)} label">${escapeHtml(label.name)}</button>`,
                                )
                                .join("")}
                            </div>
                            <div class="card-actions">
                              <button class="label-button" type="button" data-card-id="${card.id}" aria-expanded="${openLabelCardId === card.id}" title="Manage labels">
                                <i data-lucide="tag"></i><span>Labels</span>
                              </button>
                              <button class="icon-button delete-card" type="button" data-card-id="${card.id}" title="Delete card" aria-label="Delete ${escapeHtml(card.title)}">
                                <i data-lucide="trash-2"></i>
                              </button>
                            </div>
                            ${openLabelCardId === card.id ? renderLabelMenu(card) : ""}
                          </article>
                        `;
                      })
                      .join("")}
                  </div>
                  <button class="add-card" type="button" data-column-id="${column.id}">
                    <i data-lucide="plus"></i><span>Add card</span>
                  </button>
                </article>
              `,
            )
            .join("")}
        </div>
      </section>

      <footer class="statusbar">
        <span>${state.columns.length} columns · ${cardCount()} cards · ${state.labels.length} labels</span>
        <span>LOCAL BOARD</span>
      </footer>
    </main>
  `;

  createIcons({ icons });
  bindEvents();
}

function closeLabelMenu(): void {
  if (openLabelCardId !== null) {
    openLabelCardId = null;
    render();
  }
}

function bindEvents(): void {
  root.querySelector("#reset-board")?.addEventListener("click", () => {
    if (window.confirm("Reset the board to its default columns?")) {
      Object.assign(state, createDefaultState());
      openLabelCardId = null;
      save();
      render();
    }
  });

  root.querySelectorAll<HTMLInputElement>(".card-title").forEach((input) => {
    input.addEventListener("change", () => {
      const found = findCard(input.dataset.cardId ?? "");
      if (!found) return;
      found.card.title = input.value.trim() || "Untitled";
      save();
      render();
    });
  });

  root
    .querySelectorAll<HTMLTextAreaElement>(".card-description")
    .forEach((textarea) => {
      textarea.addEventListener("change", () => {
        const found = findCard(textarea.dataset.cardId ?? "");
        if (found) {
          found.card.description = textarea.value;
          save();
        }
      });
    });

  root.querySelectorAll<HTMLButtonElement>(".add-card").forEach((button) => {
    button.addEventListener("click", () => {
      const column = state.columns.find(
        (item) => item.id === button.dataset.columnId,
      );
      if (!column) return;

      const card: Card = {
        id: crypto.randomUUID(),
        title: "Untitled",
        description: "",
        labelIds: [],
      };
      column.cards.push(card);
      save();
      render();
      root
        .querySelector<HTMLInputElement>(
          `.card-title[data-card-id="${card.id}"]`,
        )
        ?.select();
    });
  });

  root.querySelectorAll<HTMLButtonElement>(".delete-card").forEach((button) => {
    button.addEventListener("click", () => {
      const found = findCard(button.dataset.cardId ?? "");
      if (!found) return;
      found.column.cards = found.column.cards.filter(
        (card) => card.id !== found.card.id,
      );
      if (openLabelCardId === found.card.id) openLabelCardId = null;
      save();
      render();
    });
  });

  root
    .querySelectorAll<HTMLButtonElement>(".label-button, .card-label")
    .forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        openLabelCardId =
          openLabelCardId === button.dataset.cardId
            ? null
            : (button.dataset.cardId ?? null);
        render();
      });
    });

  root.querySelectorAll<HTMLButtonElement>(".menu-close").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      closeLabelMenu();
    });
  });

  root
    .querySelectorAll<HTMLButtonElement>(".label-option")
    .forEach((button) => {
      button.addEventListener("click", () => {
        const found = findCard(button.dataset.cardId ?? "");
        const labelId = button.dataset.labelId;
        if (!found || !labelId) return;

        found.card.labelIds = found.card.labelIds.includes(labelId)
          ? found.card.labelIds.filter((id) => id !== labelId)
          : [...found.card.labelIds, labelId];
        openLabelCardId = found.card.id;
        save();
        render();
      });
    });

  root
    .querySelectorAll<HTMLButtonElement>(".delete-label")
    .forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        const labelId = button.dataset.labelId;
        if (!labelId) return;

        const label = state.labels.find((item) => item.id === labelId);
        if (!label) return;
        if (!window.confirm(`Delete the "${label.name}" label?`)) return;

        state.labels = state.labels.filter((item) => item.id !== labelId);
        state.columns.forEach((column) => {
          column.cards.forEach((card) => {
            card.labelIds = card.labelIds.filter((id) => id !== labelId);
          });
        });
        save();
        render();
      });
    });

  root
    .querySelectorAll<HTMLButtonElement>(".label-color-swatch")
    .forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        const form = button.closest<HTMLFormElement>(".new-label-form");
        if (!form) return;
        form.querySelector<HTMLInputElement>("input[name='color']")!.value =
          button.dataset.color ?? "#b8d45c";
        form
          .querySelectorAll<HTMLButtonElement>(".label-color-swatch")
          .forEach((swatch) => swatch.classList.remove("selected"));
        button.classList.add("selected");
      });
    });

  root.querySelectorAll<HTMLFormElement>(".new-label-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") ?? "").trim();
      if (!name) return;

      const label: CardLabel = {
        id: crypto.randomUUID(),
        name,
        color: String(data.get("color") ?? "#b8d45c"),
      };
      state.labels.push(label);

      const found = findCard(form.dataset.cardId ?? "");
      if (found && !found.card.labelIds.includes(label.id))
        found.card.labelIds.push(label.id);
      openLabelCardId = found?.card.id ?? null;
      save();
      render();
    });
  });

  root.querySelectorAll<HTMLElement>(".drag-grip").forEach((gripElement) => {
    gripElement.addEventListener("dragstart", (event) => {
      const cardId = gripElement.dataset.cardId;
      if (!cardId) return;
      event.dataTransfer?.setData("text/plain", cardId);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
      gripElement.closest<HTMLElement>(".card")?.classList.add("dragging");
    });

    gripElement.addEventListener("dragend", () => {
      root
        .querySelectorAll(".card")
        .forEach((card) => card.classList.remove("dragging"));
      root
        .querySelectorAll(".column")
        .forEach((column) => column.classList.remove("drag-over"));
    });
  });

  root.querySelectorAll<HTMLElement>(".column").forEach((columnElement) => {
    const columnId = columnElement.dataset.columnId;

    columnElement.addEventListener("dragover", (event) => {
      event.preventDefault();
      columnElement.classList.add("drag-over");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });

    columnElement.addEventListener("dragleave", (event) => {
      if (!columnElement.contains(event.relatedTarget as Node)) {
        columnElement.classList.remove("drag-over");
      }
    });

    columnElement.addEventListener("drop", (event) => {
      event.preventDefault();
      columnElement.classList.remove("drag-over");
      const cardId = event.dataTransfer?.getData("text/plain");
      if (!cardId || !columnId) return;

      const found = findCard(cardId);
      const destination = state.columns.find(
        (column) => column.id === columnId,
      );
      if (!found || !destination || found.column.id === destination.id) return;

      found.column.cards = found.column.cards.filter(
        (card) => card.id !== cardId,
      );
      destination.cards.push(found.card);
      save();
      render();
    });
  });
}

function handleOutsideLabelClose(event: MouseEvent): void {
  if (openLabelCardId === null) return;
  const target = event.target;
  if (
    target instanceof Element &&
    target.closest(".label-menu, .label-button, .card-label")
  )
    return;
  closeLabelMenu();
}

document.addEventListener("click", handleOutsideLabelClose);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeLabelMenu();
});

document.addEventListener("contextmenu", (event) => event.preventDefault());

render();

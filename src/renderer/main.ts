import "./style/theme.css";
import "./style/app.css";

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

  if (!stored) {
    return createDefaultState();
  }

  try {
    const state = JSON.parse(stored) as BoardState;

    if (!state.columns?.length) {
      return createDefaultState();
    }

    return state;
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

    if (card) {
      return { column, card };
    }
  }

  return undefined;
}

function render(): void {
  root.innerHTML = `
    <main class="board-shell">
      <header class="app-header">
        <h1>Netizen Kanban Board</h1>
      </header>
      <section class="board" aria-label="Kanban board">
        ${state.columns
          .map(
            (column) => `
              <article class="column" data-column-id="${column.id}">
                <header class="column-header">
                  <input class="column-title" value="${escapeHtml(column.title)}" data-column-id="${column.id}" aria-label="Column title" />
                  <button class="icon-button delete-column" type="button" data-column-id="${column.id}" title="Delete column" aria-label="Delete ${escapeHtml(column.title)}">×</button>
                </header>
                <div class="card-list" data-column-id="${column.id}">
                  ${column.cards
                    .map((card) => {
                      const labels = card.labelIds
                        .map((id) =>
                          state.labels.find((label) => label.id === id),
                        )
                        .filter((label): label is CardLabel => Boolean(label));

                      return `
                        <article class="card" draggable="true" data-card-id="${card.id}">
                          <input class="card-title" value="${escapeHtml(card.title)}" data-card-id="${card.id}" aria-label="Card title" />
                          <textarea class="card-description" data-card-id="${card.id}" aria-label="Card description" rows="3">${escapeHtml(card.description)}</textarea>
                          <div class="card-labels">
                            ${labels
                              .map(
                                (label) =>
                                  `<button class="card-label" type="button" data-label-id="${label.id}" data-card-id="${card.id}" style="background:${label.color}" title="Manage ${escapeHtml(label.name)} label">${escapeHtml(label.name)}</button>`,
                              )
                              .join("")}
                          </div>
                          <div class="card-actions">
                            <button class="label-button" type="button" data-card-id="${card.id}" aria-expanded="${openLabelCardId === card.id}">Labels</button>
                            <button class="delete-card" type="button" data-card-id="${card.id}" title="Delete card" aria-label="Delete ${escapeHtml(card.title)}">×</button>
                          </div>
                          ${openLabelCardId === card.id ? renderLabelMenu(card) : ""}
                        </article>
                      `;
                    })
                    .join("")}
                </div>
                <button class="add-card" type="button" data-column-id="${column.id}">+ Add card</button>
              </article>
            `,
          )
          .join("")}
        <button class="add-column" type="button">+ Add column</button>
      </section>
    </main>
  `;

  bindEvents();
}

function renderLabelMenu(card: Card): string {
  return `
    <div class="label-menu">
      <div class="label-menu-title">Labels</div>
      <div class="label-options">
        ${state.labels
          .map(
            (label) => `
              <button class="label-option${card.labelIds.includes(label.id) ? " selected" : ""}" type="button" data-card-id="${card.id}" data-label-id="${label.id}">
                <span class="label-swatch" style="background:${label.color}"></span>
                <span>${escapeHtml(label.name)}</span>
                <span class="label-check">${card.labelIds.includes(label.id) ? "✓" : ""}</span>
              </button>
            `,
          )
          .join("")}
      </div>
      <form class="new-label-form" data-card-id="${card.id}">
        <input class="new-label-name" name="name" placeholder="New label" aria-label="New label name" required />
        <input class="new-label-color" name="color" type="color" value="#8ab4f8" aria-label="New label color" />
        <button type="submit">Add</button>
      </form>
    </div>
  `;
}

function bindEvents(): void {
  root.querySelectorAll<HTMLInputElement>(".column-title").forEach((input) => {
    input.addEventListener("change", () => {
      const column = state.columns.find(
        (item) => item.id === input.dataset.columnId,
      );

      if (column) {
        column.title = input.value.trim() || "Untitled";
        save();
        render();
      }
    });
  });

  root
    .querySelectorAll<HTMLButtonElement>(".delete-column")
    .forEach((button) => {
      button.addEventListener("click", () => {
        state.columns = state.columns.filter(
          (column) => column.id !== button.dataset.columnId,
        );
        save();
        render();
      });
    });

  root.querySelector(".add-column")?.addEventListener("click", () => {
    const column: Column = {
      id: crypto.randomUUID(),
      title: "Untitled",
      cards: [],
    };
    state.columns.push(column);
    save();
    render();

    const input = root.querySelector<HTMLInputElement>(
      `.column-title[data-column-id="${column.id}"]`,
    );
    input?.select();
  });

  root.querySelectorAll<HTMLInputElement>(".card-title").forEach((input) => {
    input.addEventListener("change", () => {
      const found = findCard(input.dataset.cardId ?? "");

      if (found) {
        found.card.title = input.value.trim() || "Untitled";
        save();
        render();
      }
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

  root.querySelectorAll<HTMLButtonElement>(".delete-card").forEach((button) => {
    button.addEventListener("click", () => {
      const found = findCard(button.dataset.cardId ?? "");

      if (found) {
        found.column.cards = found.column.cards.filter(
          (card) => card.id !== found.card.id,
        );
        if (openLabelCardId === found.card.id) {
          openLabelCardId = null;
        }
        save();
        render();
      }
    });
  });

  root.querySelectorAll<HTMLButtonElement>(".add-card").forEach((button) => {
    button.addEventListener("click", () => {
      const column = state.columns.find(
        (item) => item.id === button.dataset.columnId,
      );

      if (column) {
        const card: Card = {
          id: crypto.randomUUID(),
          title: "Untitled",
          description: "",
          labelIds: [],
        };
        column.cards.push(card);
        save();
        render();

        const input = root.querySelector<HTMLInputElement>(
          `.card-title[data-card-id="${card.id}"]`,
        );
        input?.select();
      }
    });
  });

  root
    .querySelectorAll<HTMLButtonElement>(".label-button")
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

  root.querySelectorAll<HTMLButtonElement>(".card-label").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      openLabelCardId = button.dataset.cardId ?? null;
      render();
    });
  });

  root
    .querySelectorAll<HTMLButtonElement>(".label-option")
    .forEach((button) => {
      button.addEventListener("click", () => {
        const found = findCard(button.dataset.cardId ?? "");
        const labelId = button.dataset.labelId;

        if (found && labelId) {
          found.card.labelIds = found.card.labelIds.includes(labelId)
            ? found.card.labelIds.filter((id) => id !== labelId)
            : [...found.card.labelIds, labelId];
          save();
          render();
        }
      });
    });

  root.querySelectorAll<HTMLFormElement>(".new-label-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") ?? "").trim();

      if (!name) {
        return;
      }

      const label: CardLabel = {
        id: crypto.randomUUID(),
        name,
        color: String(data.get("color") ?? "#8ab4f8"),
      };
      state.labels.push(label);

      const found = findCard(form.dataset.cardId ?? "");
      if (found && !found.card.labelIds.includes(label.id)) {
        found.card.labelIds.push(label.id);
      }

      save();
      render();
    });
  });

  root.querySelectorAll<HTMLElement>(".card").forEach((cardElement) => {
    cardElement.addEventListener("dragstart", (event) => {
      const cardId = cardElement.dataset.cardId;
      if (cardId) {
        event.dataTransfer?.setData("text/plain", cardId);
        event.dataTransfer!.effectAllowed = "move";
        cardElement.classList.add("dragging");
      }
    });

    cardElement.addEventListener("dragend", () => {
      cardElement.classList.remove("dragging");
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

      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "move";
      }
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

      if (!cardId || !columnId) {
        return;
      }

      const found = findCard(cardId);
      const destination = state.columns.find(
        (column) => column.id === columnId,
      );

      if (found && destination && found.column.id !== destination.id) {
        found.column.cards = found.column.cards.filter(
          (card) => card.id !== cardId,
        );
        destination.cards.push(found.card);
        save();
        render();
      }
    });
  });
}

render();

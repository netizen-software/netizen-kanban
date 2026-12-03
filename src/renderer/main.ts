import "./style/theme.css";
import "./style/app.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Application root was not found");
}

app.innerHTML = `
  <main class="board-shell">
    <header class="app-header">
      <h1>Netizen Kanban Board</h1>
    </header>
  </main>
`;

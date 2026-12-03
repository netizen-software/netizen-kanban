import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("netizen", {
  name: "Netizen Kanban Board",
});

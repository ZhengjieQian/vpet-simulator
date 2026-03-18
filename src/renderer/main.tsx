import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { SettingsApp } from "./SettingsApp";
import "./styles/global.css";

const view = new URLSearchParams(window.location.search).get("view");
const Root = view === "settings" ? SettingsApp : App;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);

import { useState } from "react";
import Archive from "./components/Archive";
import Calculator from "./components/Calculator";
import Clock from "./components/Clock";
import Practice from "./components/Practice";

const TABS = [
  { id: "calc", label: "Calculator" },
  { id: "clock", label: "Clock" },
  { id: "archive", label: "Equations" },
  { id: "practice", label: "Practice" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function App() {
  const [tab, setTab] = useState<TabId>("calc");
  return (
    <div className="app">
      <header className="top">
        <h1>SciHub</h1>
        <nav role="tablist" aria-label="Sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? "tab active" : "tab"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {tab === "calc" && <Calculator />}
        {tab === "clock" && <Clock />}
        {tab === "archive" && <Archive />}
        {tab === "practice" && <Practice />}
      </main>
    </div>
  );
}

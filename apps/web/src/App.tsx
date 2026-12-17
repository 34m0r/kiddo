import { useState } from "react";
import { loadConfig } from "./config.js";
import { ParentPage } from "./pages/Parent.js";
import { TeenPage } from "./pages/Teen.js";

type View = "home" | "parent" | "teen";

export function App() {
  const [view, setView] = useState<View>("home");
  const config = loadConfig();

  if (typeof config === "string") {
    return (
      <main>
        <h1>Kiddo</h1>
        <div className="card todo">{config}</div>
      </main>
    );
  }

  return (
    <main>
      <nav>
        <button className="secondary" onClick={() => setView("home")}>Home</button>
        <button className="secondary" onClick={() => setView("parent")}>Parent</button>
        <button className="secondary" onClick={() => setView("teen")}>Teen</button>
      </nav>
      {view === "home" && (
        <>
          <h1>Kiddo</h1>
          <p className="muted">Pocket money for teens. Parents set the rules, the contract enforces them.</p>
          <div className="card">
            <button onClick={() => setView("parent")}>I'm a parent</button>
          </div>
          <div className="card">
            <button className="secondary" onClick={() => setView("teen")}>I'm a teen</button>
          </div>
        </>
      )}
      {view === "parent" && <ParentPage config={config} />}
      {view === "teen" && <TeenPage config={config} />}
    </main>
  );
}

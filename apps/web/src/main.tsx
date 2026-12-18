import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { Shell } from "./components/Shell.js";
import { Landing } from "./pages/Landing.js";
import { ParentPage } from "./pages/Parent.js";
import { TeenPage } from "./pages/Teen.js";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Landing />} />
          <Route path="parent" element={<ParentPage />} />
          <Route path="teen" element={<TeenPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

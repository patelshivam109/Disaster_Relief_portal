import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppShell from "./components/AppShell";

import Dashboard from "./pages/dashboard";
import Disasters from "./pages/disasters";
import Resources from "./pages/resources";
import Volunteers from "./pages/volunteers";

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/disasters" element={<Disasters />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/volunteers" element={<Volunteers />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

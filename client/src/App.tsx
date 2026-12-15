import { Routes, Route } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import Home from "./pages/Home";
import ReactionBalancerPage from "./pages/ReactionBalancerPage";
import MolarMassPage from "./pages/MolarMassPage";
import PeriodicTablePage from "./pages/PeriodicTablePage";
import UnitConverterPage from "./pages/UnitConverterPage";
import CompositionPage from "./pages/CompositionPage";
import StoichiometryPage from "./pages/StoichiometryPage";
import AcidBasePage from "./pages/AcidBasePage";
import BufferPage from "./pages/BufferPage";
import SolutionPage from "./pages/SolutionPage";
import GasLawsPage from "./pages/GasLawsPage";
import NotFoundPage from "./pages/NotFoundPage";

export default function App() {
  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/balance" element={<ReactionBalancerPage />} />
        <Route path="/molar-mass" element={<MolarMassPage />} />
        <Route path="/periodic-table" element={<PeriodicTablePage />} />
        <Route path="/unit-converter" element={<UnitConverterPage />} />
        <Route path="/composition" element={<CompositionPage />} />
        <Route path="/stoichiometry" element={<StoichiometryPage />} />
        <Route path="/acid-base" element={<AcidBasePage />} />
        <Route path="/buffer" element={<BufferPage />} />
        <Route path="/solution" element={<SolutionPage />} />
        <Route path="/gas-laws" element={<GasLawsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}
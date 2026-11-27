import { Navigate, Route, Routes } from "react-router-dom";
import BackgroundScene from "./components/BackgroundScene";
import BootScreen from "./components/BootScreen";
import Layout from "./components/Layout";
import { useAuth } from "./context/AuthContext";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Market from "./pages/Market";
import Portfolio from "./pages/Portfolio";
import Trade from "./pages/Trade";
import Transactions from "./pages/Transactions";

export default function App() {
  const { user, booting } = useAuth();

  return (
    <>
      <BackgroundScene />
      {booting ? (
        <BootScreen />
      ) : (
        <Routes>
          <Route
            path="/login"
            element={user ? <Navigate to="/" replace /> : <Login />}
          />
          <Route
            element={user ? <Layout /> : <Navigate to="/login" replace />}
          >
            <Route index element={<Dashboard />} />
            <Route path="/market" element={<Market />} />
            <Route path="/trade" element={<Trade />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/transactions" element={<Transactions />} />
          </Route>
          <Route
            path="*"
            element={<Navigate to={user ? "/" : "/login"} replace />}
          />
        </Routes>
      )}
    </>
  );
}

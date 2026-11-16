import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import Login from "./pages/Login";
import Cadastro from "./pages/Cadastro";
import Dashboard from "./pages/Dashboard";
import Moradores from "./pages/Moradores";
import Atendimentos from "./pages/Atendimentos";
import Visitas from "./pages/Visitas";
import Alertas from "./pages/Alertas";
import Relatorios from "./pages/Relatorios";
import Admin from "./pages/Admin";
import Auditoria from "./pages/Auditoria";
import Backup from "./pages/Backup";
import Navbar from "./components/Navbar";
import LoadingScreen from "./components/LoadingScreen";
function PrivateRoute({ user, perfil, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (perfil?.ativo === false)
    return <Blocked m="Seu acesso está bloqueado." />;
  if (perfil?.aprovado === false)
    return (
      <Blocked m="Seu cadastro precisa ser aprovado pelo administrador." />
    );
  return (
    <>
      <Navbar perfil={perfil} />
      <main className="app-main">{children}</main>
    </>
  );
}
function AdminRoute({ user, perfil, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (perfil?.perfil !== "admin") return <Navigate to="/" replace />;
  return (
    <>
      <Navbar perfil={perfil} />
      <main className="app-main">{children}</main>
    </>
  );
}
function Blocked({ m }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Acesso pendente</h1>
        <p>{m}</p>
      </div>
    </div>
  );
}
export default function App() {
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  async function load(u) {
    if (!u) {
      setPerfil(null);
      return;
    }
    const s = await getDoc(doc(db, "users", u.uid));
    setPerfil(
      s.exists()
        ? { id: s.id, ...s.data() }
        : { perfil: "agente", ativo: true, aprovado: true },
    );
  }
  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        setUser(u);
        try {
          await load(u);
        } finally {
          setLoading(false);
        }
      }),
    [],
  );
  if (loading) return <LoadingScreen />;
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <Login />}
        />
        <Route
          path="/cadastro"
          element={user ? <Navigate to="/" replace /> : <Cadastro />}
        />
        <Route
          path="/"
          element={
            <PrivateRoute user={user} perfil={perfil}>
              <Dashboard user={user} perfil={perfil} />
            </PrivateRoute>
          }
        />
        <Route
          path="/moradores"
          element={
            <PrivateRoute user={user} perfil={perfil}>
              <Moradores user={user} />
            </PrivateRoute>
          }
        />
        <Route
          path="/atendimentos"
          element={
            <PrivateRoute user={user} perfil={perfil}>
              <Atendimentos user={user} />
            </PrivateRoute>
          }
        />
        <Route
          path="/visitas"
          element={
            <PrivateRoute user={user} perfil={perfil}>
              <Visitas user={user} />
            </PrivateRoute>
          }
        />
        <Route
          path="/alertas"
          element={
            <PrivateRoute user={user} perfil={perfil}>
              <Alertas user={user} />
            </PrivateRoute>
          }
        />
        <Route
          path="/relatorios"
          element={
            <PrivateRoute user={user} perfil={perfil}>
              <Relatorios />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute user={user} perfil={perfil}>
              <Admin user={user} />
            </AdminRoute>
          }
        />
        <Route
          path="/auditoria"
          element={
            <AdminRoute user={user} perfil={perfil}>
              <Auditoria />
            </AdminRoute>
          }
        />
        <Route
          path="/backup"
          element={
            <AdminRoute user={user} perfil={perfil}>
              <Backup user={user} />
            </AdminRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

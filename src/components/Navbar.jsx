import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import {
  HeartPulse,
  Users,
  ClipboardPlus,
  CalendarDays,
  Bell,
  BarChart3,
  LogOut,
  Shield,
  ClipboardList,
  Database,
} from "lucide-react";
export default function Navbar({ perfil }) {
  const nav = useNavigate();
  const isAdmin = perfil?.perfil === "admin";
  async function sair() {
    await signOut(auth);
    nav("/login");
  }
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <span className="brand-icon">
          <HeartPulse size={22} />
        </span>
        <div>
          <strong>Saúde Comunitária</strong>
          <small>{isAdmin ? "Administrador" : "Agente de Saúde"}</small>
        </div>
      </Link>
      <nav className="nav-links">
        <NavLink to="/moradores">
          <Users size={18} /> Moradores
        </NavLink>
        <NavLink to="/atendimentos">
          <ClipboardPlus size={18} /> Atendimentos
        </NavLink>
        <NavLink to="/visitas">
          <CalendarDays size={18} /> Visitas
        </NavLink>
        <NavLink to="/alertas">
          <Bell size={18} /> Alertas
        </NavLink>
        <NavLink to="/relatorios">
          <BarChart3 size={18} /> Relatórios
        </NavLink>
        {isAdmin && (
          <>
            <NavLink to="/admin">
              <Shield size={18} /> Admin
            </NavLink>
            <NavLink to="/auditoria">
              <ClipboardList size={18} /> Auditoria
            </NavLink>
            <NavLink to="/backup">
              <Database size={18} /> Backup
            </NavLink>
          </>
        )}
      </nav>
      <button className="logout-btn" onClick={sair}>
        <LogOut size={18} />
        Sair
      </button>
    </header>
  );
}

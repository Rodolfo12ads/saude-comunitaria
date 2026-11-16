import React, { useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import {
  Users,
  ClipboardPlus,
  CalendarDays,
  Bell,
  ShieldCheck,
  UserRoundCheck,
  Baby,
  HeartPulse,
  Activity,
} from "lucide-react";
import { calcularIdade } from "../utils/validators";
export default function Dashboard({ user, perfil }) {
  const [stats, setStats] = useState({
    moradores: 0,
    idosos: 0,
    gestantes: 0,
    hipertensos: 0,
    diabeticos: 0,
    visitasPendentes: 0,
    atendimentos: 0,
    alertas: 0,
  });
  const [ultimos, setUltimos] = useState([]);
  useEffect(() => {
    async function load() {
      const mS = await getDocs(collection(db, "moradores"));
      const aS = await getDocs(collection(db, "atendimentos"));
      const vS = await getDocs(collection(db, "visitas"));
      const alS = await getDocs(collection(db, "alertas"));
      const m = mS.docs.map((d) => d.data());
      const v = vS.docs.map((d) => d.data());
      setStats({
        moradores: mS.size,
        idosos: m.filter((x) => calcularIdade(x.nascimento) >= 60).length,
        gestantes: m.filter((x) => x.gestante).length,
        hipertensos: m.filter((x) =>
          String(x.condicoes || "")
            .toLowerCase()
            .includes("hipertens"),
        ).length,
        diabeticos: m.filter((x) =>
          String(x.condicoes || "")
            .toLowerCase()
            .includes("diabet"),
        ).length,
        visitasPendentes: v.filter((x) => x.status === "pendente").length,
        atendimentos: aS.size,
        alertas: alS.size,
      });
      const q = query(
        collection(db, "atendimentos"),
        orderBy("criadoEm", "desc"),
        limit(5),
      );
      const rec = await getDocs(q);
      setUltimos(rec.docs.map((d) => ({ id: d.id, ...d.data() })));
    }
    load();
  }, []);
  return (
    <div className="page">
      <section className="hero">
        <div>
          <span className="tag">Painel principal</span>
          <h1>Olá, {user?.displayName || perfil?.nome || "profissional"}.</h1>
          <p>
            Acompanhe moradores, visitas, atendimentos e indicadores importantes
            da saúde comunitária.
          </p>
        </div>
        <div className="hero-card">
          <ShieldCheck size={42} />
          <strong>Perfil: {perfil?.perfil || "agente"}</strong>
          <span>
            Controle de acesso, auditoria, backup e regras por perfil.
          </span>
        </div>
      </section>
      <section className="stats-grid extended">
        <div className="stat-card">
          <Users />
          <span>Moradores</span>
          <strong>{stats.moradores}</strong>
        </div>
        <div className="stat-card">
          <UserRoundCheck />
          <span>Idosos</span>
          <strong>{stats.idosos}</strong>
        </div>
        <div className="stat-card">
          <Baby />
          <span>Gestantes</span>
          <strong>{stats.gestantes}</strong>
        </div>
        <div className="stat-card">
          <HeartPulse />
          <span>Hipertensos</span>
          <strong>{stats.hipertensos}</strong>
        </div>
        <div className="stat-card">
          <Activity />
          <span>Diabéticos</span>
          <strong>{stats.diabeticos}</strong>
        </div>
        <div className="stat-card">
          <CalendarDays />
          <span>Visitas pendentes</span>
          <strong>{stats.visitasPendentes}</strong>
        </div>
        <div className="stat-card">
          <ClipboardPlus />
          <span>Atendimentos</span>
          <strong>{stats.atendimentos}</strong>
        </div>
        <div className="stat-card">
          <Bell />
          <span>Alertas</span>
          <strong>{stats.alertas}</strong>
        </div>
      </section>
      <section className="content-card">
        <h2>Atendimentos recentes</h2>
        {ultimos.length === 0 ? (
          <p className="muted">Nenhum atendimento.</p>
        ) : (
          <div className="list">
            {ultimos.map((i) => (
              <div className="list-item" key={i.id}>
                <strong>{i.moradorNome}</strong>
                <span>
                  {i.tipo} — {i.observacoes}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

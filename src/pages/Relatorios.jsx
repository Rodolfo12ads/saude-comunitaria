import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { calcularIdade } from "../utils/validators";
export default function Relatorios() {
  const [d, setD] = useState({
    moradores: [],
    atendimentos: [],
    visitas: [],
    alertas: [],
  });
  useEffect(() => {
    async function load() {
      const m = await getDocs(collection(db, "moradores"));
      const a = await getDocs(collection(db, "atendimentos"));
      const v = await getDocs(collection(db, "visitas"));
      const al = await getDocs(collection(db, "alertas"));
      setD({
        moradores: m.docs.map((x) => ({ id: x.id, ...x.data() })),
        atendimentos: a.docs.map((x) => ({ id: x.id, ...x.data() })),
        visitas: v.docs.map((x) => ({ id: x.id, ...x.data() })),
        alertas: al.docs.map((x) => ({ id: x.id, ...x.data() })),
      });
    }
    load();
  }, []);
  const box = [
    ["Total de moradores", d.moradores.length],
    ["Alto risco", d.moradores.filter((m) => m.risco === "alto").length],
    [
      "Idosos",
      d.moradores.filter((m) => calcularIdade(m.nascimento) >= 60).length,
    ],
    ["Gestantes", d.moradores.filter((m) => m.gestante).length],
    ["Acamados", d.moradores.filter((m) => m.acamado).length],
    ["Com deficiência", d.moradores.filter((m) => m.deficiencia).length],
    ["Atendimentos", d.atendimentos.length],
    [
      "Visitas realizadas",
      d.visitas.filter((v) => v.status === "realizada").length,
    ],
    [
      "Visitas pendentes",
      d.visitas.filter((v) => v.status === "pendente").length,
    ],
    ["Alertas", d.alertas.length],
  ];
  return (
    <div className="page">
      <section className="content-card">
        <h1>Relatórios Comunitários</h1>
        <div className="report-grid">
          {box.map(([t, v]) => (
            <div className="report-box" key={t}>
              <span>{t}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

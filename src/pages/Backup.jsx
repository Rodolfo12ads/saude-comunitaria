import React, { useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { baixarJSON } from "../utils/validators";
import { registrarAuditoria } from "../services/auditoria";
export default function Backup({ user }) {
  const [loading, setLoading] = useState(false);
  async function col(n) {
    const s = await getDocs(collection(db, n));
    return s.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  async function gerar() {
    setLoading(true);
    try {
      const dados = {
        geradoEm: new Date().toISOString(),
        moradores: await col("moradores"),
        atendimentos: await col("atendimentos"),
        visitas: await col("visitas"),
        alertas: await col("alertas"),
        users: await col("users"),
        auditoria: await col("auditoria"),
      };
      baixarJSON(`backup-saude-comunitaria-${Date.now()}.json`, dados);
      await registrarAuditoria({
        user,
        acao: "GEROU_BACKUP",
        entidade: "backup",
        detalhes: { colecoes: Object.keys(dados) },
      });
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="page">
      <section className="content-card">
        <h1>Backup</h1>
        <p className="muted">Gera arquivo JSON com os dados principais.</p>
        <button className="primary-btn" onClick={gerar} disabled={loading}>
          {loading ? "Gerando..." : "Baixar backup JSON"}
        </button>
      </section>
    </div>
  );
}

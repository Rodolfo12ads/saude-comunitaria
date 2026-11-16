import React, { useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
export default function Auditoria() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    async function load() {
      const s = await getDocs(
        query(
          collection(db, "auditoria"),
          orderBy("criadoEm", "desc"),
          limit(100),
        ),
      );
      setLogs(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    }
    load();
  }, []);
  return (
    <div className="page">
      <section className="content-card">
        <h1>Auditoria</h1>
        <div className="list">
          {logs.length === 0 ? (
            <p className="muted">Nenhum log.</p>
          ) : (
            logs.map((l) => (
              <div className="list-item" key={l.id}>
                <strong>{l.acao}</strong>
                <span>
                  {l.entidade} {l.entidadeId || ""}
                </span>
                <small>
                  {l.usuarioNome} — {l.usuarioEmail}
                </small>
                <small>{JSON.stringify(l.detalhes || {})}</small>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

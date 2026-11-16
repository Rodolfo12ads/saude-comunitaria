import React, { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { registrarAuditoria } from "../services/auditoria";
export default function Alertas({ user }) {
  const [alertas, setAlertas] = useState([]);
  const [form, setForm] = useState({
    titulo: "",
    categoria: "Vacinação",
    prioridade: "normal",
    mensagem: "",
  });
  function up(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }
  async function load() {
    const s = await getDocs(
      query(collection(db, "alertas"), orderBy("criadoEm", "desc")),
    );
    setAlertas(s.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  async function salvar(e) {
    e.preventDefault();
    const ref = await addDoc(collection(db, "alertas"), {
      ...form,
      criadoPor: user.uid,
      criadoEm: serverTimestamp(),
    });
    await registrarAuditoria({
      user,
      acao: "PUBLICOU_ALERTA",
      entidade: "alertas",
      entidadeId: ref.id,
      detalhes: { titulo: form.titulo },
    });
    setForm({
      titulo: "",
      categoria: "Vacinação",
      prioridade: "normal",
      mensagem: "",
    });
    load();
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="page two-columns">
      <section className="content-card">
        <h1>Alertas de Saúde</h1>
        <form onSubmit={salvar} className="form">
          <label>
            Título
            <input name="titulo" value={form.titulo} onChange={up} required />
          </label>
          <label>
            Categoria
            <select name="categoria" value={form.categoria} onChange={up}>
              <option>Vacinação</option>
              <option>Dengue</option>
              <option>Hipertensão</option>
              <option>Diabetes</option>
              <option>Campanha SUS</option>
              <option>Outro</option>
            </select>
          </label>
          <label>
            Prioridade
            <select name="prioridade" value={form.prioridade} onChange={up}>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
              <option value="urgente">Urgente</option>
            </select>
          </label>
          <label>
            Mensagem
            <textarea
              name="mensagem"
              value={form.mensagem}
              onChange={up}
              required
            />
          </label>
          <button className="primary-btn">Publicar alerta</button>
        </form>
      </section>
      <section className="content-card">
        <h2>Alertas publicados</h2>
        {alertas.length === 0 ? (
          <p className="muted">Nenhum alerta.</p>
        ) : (
          <div className="list">
            {alertas.map((a) => (
              <div className={`list-item alert ${a.prioridade}`} key={a.id}>
                <strong>{a.titulo}</strong>
                <span>
                  {a.categoria} — {a.prioridade}
                </span>
                <small>{a.mensagem}</small>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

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
export default function Atendimentos({ user }) {
  const [moradores, setMoradores] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [form, setForm] = useState({
    moradorId: "",
    moradorNome: "",
    tipo: "Visita domiciliar",
    data: "",
    observacoes: "",
    encaminhamento: "",
    sinaisVitais: "",
  });
  function up(e) {
    const { name, value } = e.target;
    if (name === "moradorId") {
      const m = moradores.find((x) => x.id === value);
      setForm({ ...form, moradorId: value, moradorNome: m?.nome || "" });
      return;
    }
    setForm({ ...form, [name]: value });
  }
  async function load() {
    const m = await getDocs(
      query(collection(db, "moradores"), orderBy("nome")),
    );
    setMoradores(m.docs.map((d) => ({ id: d.id, ...d.data() })));
    const a = await getDocs(
      query(collection(db, "atendimentos"), orderBy("criadoEm", "desc")),
    );
    setAtendimentos(a.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  async function salvar(e) {
    e.preventDefault();
    const ref = await addDoc(collection(db, "atendimentos"), {
      ...form,
      criadoPor: user.uid,
      criadoEm: serverTimestamp(),
    });
    await registrarAuditoria({
      user,
      acao: "REGISTROU_ATENDIMENTO",
      entidade: "atendimentos",
      entidadeId: ref.id,
      detalhes: { moradorNome: form.moradorNome, tipo: form.tipo },
    });
    setForm({
      moradorId: "",
      moradorNome: "",
      tipo: "Visita domiciliar",
      data: "",
      observacoes: "",
      encaminhamento: "",
      sinaisVitais: "",
    });
    load();
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="page two-columns">
      <section className="content-card">
        <h1>Registro de Atendimentos</h1>
        <p className="muted">
          Registre triagens, sinais vitais, orientações e encaminhamentos.
        </p>
        <form onSubmit={salvar} className="form">
          <label>
            Morador
            <select
              name="moradorId"
              value={form.moradorId}
              onChange={up}
              required
            >
              <option value="">Selecione</option>
              {moradores.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tipo
            <select name="tipo" value={form.tipo} onChange={up}>
              <option>Visita domiciliar</option>
              <option>Orientação de saúde</option>
              <option>Triagem</option>
              <option>Acompanhamento</option>
              <option>Encaminhamento</option>
              <option>Vacinação</option>
            </select>
          </label>
          <label>
            Data
            <input
              type="date"
              name="data"
              value={form.data}
              onChange={up}
              required
            />
          </label>
          <label>
            Sinais vitais
            <input
              name="sinaisVitais"
              value={form.sinaisVitais}
              onChange={up}
              placeholder="PA 120x80, glicemia 98"
            />
          </label>
          <label>
            Observações
            <textarea
              name="observacoes"
              value={form.observacoes}
              onChange={up}
              required
            />
          </label>
          <label>
            Encaminhamento
            <input
              name="encaminhamento"
              value={form.encaminhamento}
              onChange={up}
            />
          </label>
          <button className="primary-btn">Salvar atendimento</button>
        </form>
      </section>
      <section className="content-card">
        <h2>Histórico</h2>
        {atendimentos.length === 0 ? (
          <p className="muted">Nenhum atendimento.</p>
        ) : (
          <div className="list">
            {atendimentos.map((a) => (
              <div className="list-item" key={a.id}>
                <strong>{a.moradorNome}</strong>
                <span>
                  {a.tipo} — {a.data}
                </span>
                <small>{a.sinaisVitais}</small>
                <small>{a.observacoes}</small>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

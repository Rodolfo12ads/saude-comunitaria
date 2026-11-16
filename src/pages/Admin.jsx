import React, { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth, db } from "../firebase";
import { registrarAuditoria } from "../services/auditoria";
export default function Admin({ user }) {
  const [usuarios, setUsuarios] = useState([]);
  async function load() {
    const s = await getDocs(
      query(collection(db, "users"), orderBy("criadoEm", "desc")),
    );
    setUsuarios(s.docs.map((d) => ({ id: d.id, ...d.data() })));
  }
  async function upd(id, dados, acao) {
    await updateDoc(doc(db, "users", id), dados);
    await registrarAuditoria({
      user,
      acao,
      entidade: "users",
      entidadeId: id,
      detalhes: dados,
    });
    load();
  }
  async function reset(email) {
    await sendPasswordResetEmail(auth, email);
    await registrarAuditoria({
      user,
      acao: "ENVIOU_RESET_SENHA",
      entidade: "users",
      detalhes: { email },
    });
    alert("E-mail de redefinição enviado.");
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="page">
      <section className="content-card">
        <h1>Administração</h1>
        <p className="muted">
          Aprovar, bloquear, alterar perfil e resetar senha.
        </p>
        <div className="list">
          {usuarios.map((u) => (
            <div className="list-item admin-user" key={u.id}>
              <div>
                <strong>{u.nome || u.email}</strong>
                <span>{u.email}</span>
                <small>
                  Perfil: {u.perfil} | Ativo: {String(u.ativo)} | Aprovado:{" "}
                  {String(u.aprovado)}
                </small>
              </div>
              <div className="row-actions">
                <button
                  onClick={() =>
                    upd(u.id, { aprovado: true }, "APROVOU_USUARIO")
                  }
                >
                  Aprovar
                </button>
                <button
                  onClick={() =>
                    upd(u.id, { ativo: false }, "BLOQUEOU_USUARIO")
                  }
                >
                  Bloquear
                </button>
                <button
                  onClick={() =>
                    upd(u.id, { ativo: true }, "DESBLOQUEOU_USUARIO")
                  }
                >
                  Desbloquear
                </button>
                <button
                  onClick={() =>
                    upd(u.id, { perfil: "agente" }, "ALTEROU_PERFIL_AGENTE")
                  }
                >
                  Agente
                </button>
                <button
                  onClick={() =>
                    upd(u.id, { perfil: "admin" }, "ALTEROU_PERFIL_ADMIN")
                  }
                >
                  Admin
                </button>
                <button onClick={() => reset(u.email)}>Resetar senha</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

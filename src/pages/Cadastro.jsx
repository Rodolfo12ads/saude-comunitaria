import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { HeartPulse } from "lucide-react";
export default function Cadastro() {
  const nav = useNavigate();
  const [form, setForm] = useState({
    nome: "",
    email: "",
    senha: "",
    perfil: "agente",
    unidade: "",
    telefone: "",
  });
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  function up(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }
  async function save(e) {
    e.preventDefault();
    setLoading(true);
    setErro("");
    try {
      const c = await createUserWithEmailAndPassword(
        auth,
        form.email,
        form.senha,
      );
      await updateProfile(c.user, { displayName: form.nome });
      await setDoc(doc(db, "users", c.user.uid), {
        nome: form.nome,
        email: form.email,
        perfil: form.perfil,
        unidade: form.unidade,
        telefone: form.telefone,
        ativo: true,
        aprovado: form.perfil === "admin",
        criadoEm: serverTimestamp(),
      });
      nav("/");
    } catch (error) {
      console.error(error);
      setErro(
        error.code === "auth/email-already-in-use"
          ? "Este e-mail já está cadastrado."
          : `Erro: ${error.code || error.message}`,
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <section className="auth-page">
      <div className="auth-card large">
        <div className="auth-logo">
          <HeartPulse size={38} />
        </div>
        <h1>Criar Cadastro</h1>
        <p>Cadastro com aprovação por administrador.</p>
        <form onSubmit={save} className="form">
          <label>
            Nome
            <input name="nome" value={form.nome} onChange={up} required />
          </label>
          <label>
            E-mail
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={up}
              required
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              name="senha"
              value={form.senha}
              onChange={up}
              minLength="6"
              required
            />
          </label>
          <label>
            Telefone
            <input name="telefone" value={form.telefone} onChange={up} />
          </label>
          <label>
            Perfil
            <select name="perfil" value={form.perfil} onChange={up}>
              <option value="agente">Agente de Saúde</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
          <label>
            Unidade/Bairro
            <input name="unidade" value={form.unidade} onChange={up} />
          </label>
          {erro && <div className="error-box">{erro}</div>}
          <button className="primary-btn" disabled={loading}>
            {loading ? "Criando..." : "Criar conta"}
          </button>
        </form>
        <p className="auth-footer">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </section>
  );
}

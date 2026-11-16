import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { HeartPulse } from "lucide-react";
export default function Login() {
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", senha: "" });
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  function up(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }
  async function perfilGoogle(u) {
    const r = doc(db, "users", u.uid);
    const s = await getDoc(r);
    if (!s.exists())
      await setDoc(r, {
        nome: u.displayName || "Usuário Google",
        email: u.email,
        perfil: "agente",
        unidade: "",
        ativo: true,
        aprovado: false,
        criadoEm: serverTimestamp(),
      });
  }
  async function login(e) {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, form.email, form.senha);
      nav("/");
    } catch (err) {
      console.error(err);
      setErro("Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  }
  async function google() {
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, new GoogleAuthProvider());
      await perfilGoogle(res.user);
      nav("/");
    } catch (e) {
      setErro("Não foi possível entrar com Google.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <HeartPulse size={38} />
        </div>
        <h1>Entrar no Sistema</h1>
        <p>Controle moradores, visitas e atendimentos da comunidade.</p>
        <form onSubmit={login} className="form">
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
              required
            />
          </label>
          {erro && <div className="error-box">{erro}</div>}
          <button className="primary-btn" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </button>
          <button type="button" className="google-btn" onClick={google}>
            Entrar com Google
          </button>
        </form>
        <p className="auth-footer">
          Ainda não tem conta? <Link to="/cadastro">Criar cadastro</Link>
        </p>
      </div>
    </section>
  );
}

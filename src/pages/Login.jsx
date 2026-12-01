import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { Eye, EyeOff, LogIn, Mail } from 'lucide-react';
import { auth } from '../firebase';
import AuthLayout from '../components/AuthLayout';
import { Feedback } from '../components/UI';
export default function Login() {
  const [email,setEmail] = useState(''), [senha,setSenha] = useState(''), [show,setShow] = useState(false), [busy,setBusy] = useState(''), [error,setError] = useState(''), [success,setSuccess] = useState('');
  async function run(mode,fn) {
    if (busy) return;
    setBusy(mode); setError(''); setSuccess('');
    try { await fn(); }
    catch (e) { setError(e.code === 'auth/too-many-requests' ? 'Muitas tentativas. Aguarde e tente novamente.' : mode === 'reset' ? 'Não foi possível processar a solicitação. Confira o e-mail e sua conexão.' : 'Não foi possível acessar. Confira suas credenciais e tente novamente.'); }
    finally { setBusy(''); }
  }
  function reset() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Informe um endereço de e-mail válido.'); setSuccess(''); return; }
    run('reset', async () => {
      auth.languageCode = 'pt-BR';
      try { await sendPasswordResetEmail(auth,email.trim()); }
      catch(e) { if(e.code !== 'auth/user-not-found') throw e; }
      setSuccess('Caso exista uma conta associada ao e-mail informado, você receberá as instruções para redefinir sua senha. Verifique a caixa de entrada e a pasta de spam.');
    });
  }
  return <AuthLayout title="Acesso ao sistema" description="Utilize seu e-mail e sua senha para acessar a plataforma de gestão em saúde."><form className="form" onSubmit={e => { e.preventDefault(); run('login',()=>signInWithEmailAndPassword(auth,email.trim(),senha)); }}>
    <label>E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username" placeholder="nome@exemplo.com" disabled={!!busy}/></label>
    <label>Senha<div className="password-wrap"><input type={show?'text':'password'} value={senha} onChange={e=>setSenha(e.target.value)} required autoComplete="current-password" disabled={!!busy}/><button type="button" className="icon-btn" aria-label={show?'Ocultar senha':'Mostrar senha'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></label>
    <Feedback error={error} success={success}/>
    <button className="primary-btn" disabled={!!busy}><LogIn size={18}/>{busy==='login'?'Acessando...':'Entrar'}</button>
    <button type="button" className="secondary-btn" disabled={!!busy} onClick={reset}><Mail size={18}/>{busy==='reset'?'Processando...':'Esqueci minha senha'}</button>
    </form><p className="auth-footer">Ainda não possui acesso? <Link to="/cadastro">Solicitar cadastro</Link></p></AuthLayout>;
}

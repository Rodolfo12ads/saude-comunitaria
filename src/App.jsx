import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { clearMetrics } from './hooks/metrics';
import Login from './pages/Login';
import Cadastro from './pages/Cadastro';
import Dashboard from './pages/Dashboard';
import Moradores from './pages/Moradores';
import Atendimentos from './pages/Atendimentos';
import Visitas from './pages/Visitas';
import Alertas from './pages/Alertas';
import Relatorios from './pages/Relatorios';
import Admin from './pages/Admin';
import Auditoria from './pages/Auditoria';
import Backup from './pages/Backup';
import Navbar from './components/Navbar';
import LoadingScreen from './components/LoadingScreen';
function Blocked({ message }) { return <div className="auth-page blocked"><section className="auth-card"><h1>Acesso indisponível</h1><p>{message}</p><div className="form"><button className="primary-btn" onClick={() => signOut(auth).catch(() => alert('Não foi possível sair.'))}>Voltar ao login</button></div></section></div>; }
function Protected({ user, perfil, admin = false, children }) { if (!user)
    return <Navigate to="/login" replace/>; if (!perfil || perfil.ativo !== true || perfil.aprovado !== true || !['agente', 'admin'].includes(perfil.perfil))
    return <Blocked message="Seu cadastro precisa estar ativo e aprovado pelo administrador."/>; if (admin && perfil.perfil !== 'admin')
    return <Navigate to="/" replace/>; return <><Navbar perfil={perfil}/><main className="app-main">{children}</main></>; }
export default function App() {
    const [state, setState] = useState({ user: null, perfil: null, loading: true, error: false });
    useEffect(() => { let stopProfile = () => { }, active = true, version = 0; const stopAuth = onAuthStateChanged(auth, user => { const v = ++version; stopProfile(); clearMetrics(); if (!active)
        return; if (!user) {
        setState({ user: null, perfil: null, loading: false, error: false });
        return;
    } setState({ user, perfil: null, loading: true, error: false }); stopProfile = onSnapshot(doc(db, 'users', user.uid), snap => { if (active && v === version)
        setState({ user, perfil: snap.exists() ? { id: snap.id, ...snap.data() } : null, loading: false, error: false }); }, () => { if (active && v === version)
        setState({ user, perfil: null, loading: false, error: true }); }); }, () => { if (active)
        setState({ user: null, perfil: null, loading: false, error: true }); }); return () => { active = false; stopAuth(); stopProfile(); }; }, []);
    const { user, perfil, loading, error } = state;
    if (loading)
        return <LoadingScreen />;
    if (error)
        return <Blocked message="Não foi possível consultar sua conta. Verifique a conexão e tente entrar novamente."/>;
    const protect = (children, admin = false) => <Protected user={user} perfil={perfil} admin={admin}>{children}</Protected>;
    return <BrowserRouter><Routes><Route path="/login" element={user ? <Navigate to="/" replace/> : <Login />}/><Route path="/cadastro" element={user ? <Navigate to="/" replace/> : <Cadastro />}/><Route path="/" element={protect(<Dashboard user={user} perfil={perfil}/>)}/><Route path="/moradores" element={protect(<Moradores user={user} perfil={perfil}/>)}/><Route path="/atendimentos" element={protect(<Atendimentos user={user}/>)}/><Route path="/visitas" element={protect(<Visitas user={user}/>)}/><Route path="/alertas" element={protect(<Alertas user={user}/>)}/><Route path="/relatorios" element={protect(<Relatorios />)}/><Route path="/admin" element={protect(<Admin user={user}/>, true)}/><Route path="/auditoria" element={protect(<Auditoria />, true)}/><Route path="/backup" element={protect(<Backup user={user}/>, true)}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter>;
}

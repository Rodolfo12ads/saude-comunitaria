import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import AuthLayout from '../components/AuthLayout';
import { Feedback } from '../components/UI';
import { UserPlus } from 'lucide-react';
export default function Cadastro() {
    const [form, setForm] = useState({ nome: '', email: '', senha: '', telefone: '', unidade: '' }), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const up = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    async function save(e) { e.preventDefault(); setBusy(true); setError(''); let account = null; try {
        const c = await createUserWithEmailAndPassword(auth, form.email.trim(), form.senha);
        account = c.user;
        await setDoc(doc(db, 'users', account.uid), { nome: form.nome.trim(), email: form.email.trim(), telefone: form.telefone, unidade: form.unidade, perfil: 'agente', ativo: true, aprovado: false, criadoEm: serverTimestamp() });
        await updateProfile(account, { displayName: form.nome.trim() });
    }
    catch (e) {
        if (account)
            await signOut(auth).catch(() => { });
        setError(e.code === 'auth/email-already-in-use' ? 'Este e-mail já está cadastrado.' : account ? 'Conta criada, mas o cadastro não foi concluído. Solicite ajuda ao administrador.' : 'Não foi possível cadastrar: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    return <AuthLayout title="Criar cadastro" description="A conta será liberada após aprovação do administrador." large><form className="form grid-form" onSubmit={save}><label className="full">Nome completo<input name="nome" value={form.nome} onChange={up} required autoComplete="name"/></label><label className="full">E-mail<input name="email" type="email" value={form.email} onChange={up} required autoComplete="email"/></label><label className="full">Senha<input name="senha" type="password" minLength={6} value={form.senha} onChange={up} required autoComplete="new-password"/></label><label>Telefone<input name="telefone" type="tel" value={form.telefone} onChange={up} autoComplete="tel"/></label><label>Unidade/Bairro<input name="unidade" value={form.unidade} onChange={up}/></label><div className="notice full">Perfil inicial: Agente de saúde. Permissões administrativas são concedidas exclusivamente pelo administrador.</div><div className="full"><Feedback error={error}/></div><button className="primary-btn full" disabled={busy}><UserPlus size={18}/>{busy ? 'Criando conta...' : 'Criar conta'}</button></form><p className="auth-footer">Já tem conta? <Link to="/login">Entrar</Link></p></AuthLayout>;
}

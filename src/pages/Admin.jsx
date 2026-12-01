import React, { useMemo, useState } from 'react';
import { doc, orderBy, updateDoc } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '../firebase';
import { registrarAuditoria } from '../services/auditoria';
import usePaged from '../hooks/usePaged';
import { Heading, Feedback, Empty, Pager, dateLabel } from '../components/UI';
export default function Admin({ user }) {
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
    const constraints = useMemo(() => [orderBy('criadoEm', 'desc')], []);
    const data = usePaged('users', constraints);
    async function run(fn) { if (busy)
        return; setBusy(true); setError(''); setSuccess(''); try {
        await fn();
    }
    catch (e) {
        setError('Não foi possível concluir: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    function upd(u, values, acao) { if (u.id === user.uid) {
        setError('Não altere o acesso da sua própria conta por este painel.');
        return;
    } if (!confirm(`Confirma a alteração de acesso de ${u.nome || u.email}?`))
        return; run(async () => { await updateDoc(doc(db, 'users', u.id), values); await registrarAuditoria({ user, acao, entidade: 'users', entidadeId: u.id, detalhes: values }); setSuccess('Permissões atualizadas.'); data.refresh(); }); }
    function reset(u) { if (!confirm(`Enviar redefinição para ${u.email}?`))
        return; run(async () => { auth.languageCode = 'pt-BR'; await sendPasswordResetEmail(auth, u.email); await registrarAuditoria({ user, acao: 'ENVIOU_RESET_SENHA', entidade: 'users', entidadeId: u.id, detalhes: { email: u.email } }); setSuccess('Solicitação de redefinição encaminhada. Oriente o profissional a verificar sua caixa de entrada e a pasta de spam.'); }); }
    return <div className="page"><Heading title="Administração" description="Gerencie contas, perfis e permissões."/><Feedback error={error} success={success}/><section className="content-card"><h2>Usuários cadastrados</h2>{!data.loading && !data.items.length && !data.error && <Empty>Nenhum usuário.</Empty>}<div className="list">{data.items.map(u => <article className="list-item admin-user" key={u.id}><div><strong>{u.nome || u.email}{u.id === user.uid ? ' (você)' : ''}</strong><span>{u.email}</span><small>{u.unidade || 'Unidade não informada'} • {dateLabel(u.criadoEm)}</small><div className="chips"><span>{u.perfil === 'admin' ? 'Administrador' : 'Agente'}</span><span className={`status ${u.ativo ? 'realizada' : 'cancelada'}`}>{u.ativo ? 'Ativo' : 'Bloqueado'}</span><span className={`status ${u.aprovado ? 'realizada' : 'pendente'}`}>{u.aprovado ? 'Aprovado' : 'Aguardando aprovação'}</span></div></div><div className="row-actions">{u.id !== user.uid && <>{!u.aprovado && <button disabled={busy} onClick={() => upd(u, { aprovado: true }, 'APROVOU_USUARIO')}>Aprovar</button>}{u.ativo ? <button className="danger-btn" disabled={busy} onClick={() => upd(u, { ativo: false }, 'BLOQUEOU_USUARIO')}>Bloquear</button> : <button disabled={busy} onClick={() => upd(u, { ativo: true }, 'DESBLOQUEOU_USUARIO')}>Desbloquear</button>}<button disabled={busy} onClick={() => upd(u, { perfil: u.perfil === 'admin' ? 'agente' : 'admin' }, u.perfil === 'admin' ? 'ALTEROU_PERFIL_AGENTE' : 'ALTEROU_PERFIL_ADMIN')}>{u.perfil === 'admin' ? 'Tornar agente' : 'Tornar admin'}</button></>}<button disabled={busy || !u.email} onClick={() => reset(u)}>Redefinir senha</button></div></article>)}</div><Pager data={data}/></section></div>;
}

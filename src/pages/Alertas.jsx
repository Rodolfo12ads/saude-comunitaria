import React, { useMemo, useState } from 'react';
import { collection, addDoc, orderBy, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { registrarAuditoria } from '../services/auditoria';
import usePaged from '../hooks/usePaged';
import { Heading, Feedback, Empty, Workspace, Pager, dateLabel } from '../components/UI';
const initial = () => ({ titulo: '', categoria: 'Vacinação', prioridade: 'normal', mensagem: '' });
export default function Alertas({ user }) {
    const [form, setForm] = useState(initial), [tab, setTab] = useState('list'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
    const constraints = useMemo(() => [orderBy('criadoEm', 'desc')], []);
    const data = usePaged('alertas', constraints);
    const up = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    async function save(e) { e.preventDefault(); setBusy(true); setError(''); setSuccess(''); try {
        const r = await addDoc(collection(db, 'alertas'), { ...form, criadoPor: user.uid, criadoEm: serverTimestamp() });
        await registrarAuditoria({ user, acao: 'PUBLICOU_ALERTA', entidade: 'alertas', entidadeId: r.id, detalhes: { titulo: form.titulo } });
        setForm(initial());
        setSuccess('Alerta publicado.');
        setTab('list');
        data.refresh();
    }
    catch (e) {
        setError('Não foi possível publicar: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    const register = <><h2>Novo alerta</h2><form className="form" onSubmit={save}><label>Título<input name="titulo" value={form.titulo} onChange={up} required/></label><label>Categoria<select name="categoria" value={form.categoria} onChange={up}>{['Vacinação', 'Dengue', 'Hipertensão', 'Diabetes', 'Campanha SUS', 'Outro'].map(t => <option key={t}>{t}</option>)}</select></label><label>Prioridade<select name="prioridade" value={form.prioridade} onChange={up}><option value="normal">Normal</option><option value="alta">Alta</option><option value="urgente">Urgente</option></select></label><label>Mensagem<textarea name="mensagem" value={form.mensagem} onChange={up} required/></label><button className="primary-btn" disabled={busy}>{busy ? 'Publicando...' : 'Publicar alerta'}</button></form></>;
    const list = <><h2>Alertas publicados</h2>{!data.loading && !data.items.length && !data.error && <Empty>Nenhum alerta.</Empty>}<div className="list">{data.items.map(a => <article className={`list-item alert ${a.prioridade}`} key={a.id}><span className={`status ${a.prioridade}`}>{a.prioridade}</span><strong>{a.titulo}</strong><small>{a.categoria} • {dateLabel(a.criadoEm)}</small><p>{a.mensagem}</p></article>)}</div><Pager data={data}/></>;
    return <div className="page"><Heading title="Alertas de saúde" description="Comunicados e campanhas para a comunidade."><button className="primary-btn" onClick={() => { setTab('form'); window.scrollTo({ top: 0 }); }}>Novo alerta</button></Heading><Feedback error={error} success={success}/><Workspace tab={tab} setTab={setTab} form={register} list={list} formTitle="Publicar" listTitle="Alertas"/></div>;
}

import React, { useMemo, useState } from 'react';
import { collection, addDoc, orderBy, serverTimestamp, startAt, endAt } from 'firebase/firestore';
import { db } from '../firebase';
import { normalizarNome } from '../utils/busca';
import { registrarAuditoria } from '../services/auditoria';
import usePaged from '../hooks/usePaged';
import { Heading, Feedback, Empty, Workspace, Pager, DemoMark, SearchBox, ResidentPicker, dateLabel } from '../components/UI';
const initial = () => ({ moradorId: '', moradorNome: '', tipo: 'Visita domiciliar', data: '', observacoes: '', encaminhamento: '', sinaisVitais: '' });
export default function Atendimentos({ user }) {
    const [form, setForm] = useState(initial), [tab, setTab] = useState('list'), [term, setTerm] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
    const constraints = useMemo(() => term ? [orderBy('moradorNomeBusca'), startAt(normalizarNome(term)), endAt(normalizarNome(term) + '\uf8ff')] : [orderBy('criadoEm', 'desc')], [term]);
    const data = usePaged('atendimentos', constraints);
    const up = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    async function salvar(e) { e.preventDefault(); if (busy) return; if (!form.moradorId) { setError('Selecione um morador antes de salvar.'); return; } setBusy(true); setError(''); setSuccess(''); try {
        const ref = await addDoc(collection(db, 'atendimentos'), { ...form, moradorNomeBusca: normalizarNome(form.moradorNome), criadoPor: user.uid, criadoEm: serverTimestamp() });
        await registrarAuditoria({ user, acao: 'REGISTROU_ATENDIMENTO', entidade: 'atendimentos', entidadeId: ref.id, detalhes: { moradorNome: form.moradorNome, tipo: form.tipo } });
        setForm(initial());
        setSuccess('Atendimento registrado com sucesso.');
        setTab('list');
        data.refresh();
    }
    catch (e) {
        setError('Não foi possível salvar: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    const register = <><h2>Novo atendimento</h2><p className="muted">Triagens, orientações e encaminhamentos.</p><form className="form" onSubmit={salvar}><ResidentPicker value={form.moradorId} name={form.moradorNome} onSelect={m => setForm(f => ({ ...f, moradorId: m?.id || '', moradorNome: m?.nome || '' }))}/><label>Tipo<select name="tipo" value={form.tipo} onChange={up}>{['Visita domiciliar', 'Orientação de saúde', 'Triagem', 'Acompanhamento', 'Encaminhamento', 'Vacinação'].map(t => <option key={t}>{t}</option>)}</select></label><label>Data<input type="date" name="data" value={form.data} onChange={up} required/></label><label>Sinais vitais<input name="sinaisVitais" value={form.sinaisVitais} onChange={up} placeholder="Registre os valores observados"/></label><label>Observações<textarea name="observacoes" value={form.observacoes} onChange={up} required/></label><label>Encaminhamento<input name="encaminhamento" value={form.encaminhamento} onChange={up}/></label><button className="primary-btn" disabled={busy}>{busy ? 'Salvando...' : 'Salvar atendimento'}</button></form></>;
    const list = <><h2>Histórico de atendimentos</h2><SearchBox onSearch={setTerm}/>{!data.loading && !data.items.length && !data.error && <Empty>Nenhum atendimento encontrado.</Empty>}<div className="list">{data.items.map(a => <article className="list-item" key={a.id}><strong>{a.moradorNome}</strong><span>{a.tipo} • {dateLabel(a.data)}</span>{a.visitaId && <small>Vinculado a uma visita domiciliar</small>}<small>{a.sinaisVitais}</small><p>{a.observacoes}</p>{a.encaminhamento && <small>Encaminhamento: {a.encaminhamento}</small>}<DemoMark record={a}/></article>)}</div><Pager data={data}/></>;
    return <div className="page"><Heading title="Atendimentos" description="Registre e consulte o histórico de saúde."><button className="primary-btn" onClick={() => { setTab('form'); window.scrollTo({ top: 0 }); }}>Novo atendimento</button></Heading><Feedback error={error} success={success}/><Workspace tab={tab} setTab={setTab} form={register} list={list} formTitle="Registrar" listTitle="Histórico"/></div>;
}

import { preparePhoto } from '../components/photo';
import React, { useMemo, useState } from 'react';
import { collection, addDoc, doc, updateDoc, query, orderBy, serverTimestamp, startAt, endAt } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { MapPin } from 'lucide-react';
import { db } from '../firebase';
import { normalizarNome } from '../utils/busca';
import { dataHoraLocalISO } from '../utils/validators';
import { registrarAuditoria } from '../services/auditoria';
import usePaged from '../hooks/usePaged';
import SignaturePad from '../components/SignaturePad';
import VisitDetails from '../components/VisitDetails';
import { Heading, Feedback, Empty, Workspace, Pager, DemoMark, SearchBox, ResidentPicker, dateLabel } from '../components/UI';
const initial = () => ({ moradorId: '', moradorNome: '', dataHora: dataHoraLocalISO(), motivo: '', status: 'pendente', latitude: '', longitude: '', fotoVisita: '', assinatura: '' });
export default function Visitas({ user }) {
    const [form, setForm] = useState(initial), [tab, setTab] = useState('list'), [term, setTerm] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState(''), [gpsStatus, setGpsStatus] = useState(''), [gpsBusy, setGpsBusy] = useState(false), [reset, setReset] = useState(0), [photoBusy, setPhotoBusy] = useState(false), [changing, setChanging] = useState(null);
    const constraints = useMemo(() => term ? [orderBy('moradorNomeBusca'), startAt(normalizarNome(term)), endAt(normalizarNome(term) + '\uf8ff')] : [orderBy('criadoEm', 'desc')], [term]);
    const data = usePaged('visitas', constraints);
    const up = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    async function foto(e) { const file = e.target.files?.[0]; setPhotoBusy(true); setError(''); try {
        const img = await preparePhoto(file);
        setForm(f => ({ ...f, fotoVisita: img }));
    }
    catch (err) {
        e.target.value = '';
        setForm(f => ({ ...f, fotoVisita: '' }));
        setError(err.message);
    }
    finally {
        setPhotoBusy(false);
    } }
    async function gps() { setGpsBusy(true); setGpsStatus('Capturando localização...'); try {
        if (Capacitor.isNativePlatform()) {
            const p = await Geolocation.requestPermissions();
            if (p.location !== 'granted' && p.coarseLocation !== 'granted')
                throw new Error('Permissão de localização não concedida.');
        }
        const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000 });
        setForm(f => ({ ...f, latitude: String(p.coords.latitude), longitude: String(p.coords.longitude) }));
        setGpsStatus('Localização capturada.');
    }
    catch (e) {
        setGpsStatus('GPS indisponível. Confira as permissões e a localização do aparelho.');
    }
    finally {
        setGpsBusy(false);
    } }
    async function salvar(e) { e.preventDefault(); if (busy) return; if (!form.moradorId) { setError('Selecione um morador antes de salvar.'); return; } setBusy(true); setError(''); setSuccess(''); try {
        const r = await addDoc(collection(db, 'visitas'), { ...form, moradorNomeBusca: normalizarNome(form.moradorNome), criadoPor: user.uid, criadoEm: serverTimestamp() });
        await registrarAuditoria({ user, acao: 'AGENDOU_VISITA', entidade: 'visitas', entidadeId: r.id, detalhes: { moradorNome: form.moradorNome, motivo: form.motivo } });
        setForm(initial());
        setGpsStatus('');
        setReset(v => v + 1);
        setTab('list');
        setSuccess('Visita salva.');
        data.refresh();
    }
    catch (e) {
        setError('Não foi possível salvar: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    async function status(id, s) { setChanging(id); setError(''); setSuccess(''); try {
        await updateDoc(doc(db, 'visitas', id), { status: s, atualizadoEm: serverTimestamp(), atualizadoPor: user.uid });
        await registrarAuditoria({ user, acao: 'ALTEROU_STATUS_VISITA', entidade: 'visitas', entidadeId: id, detalhes: { status: s } });
        setSuccess('Status atualizado.');
        data.refresh();
    }
    catch (e) {
        setError('Não foi possível atualizar: ' + (e.code || e.message));
    }
    finally {
        setChanging(null);
    } }
    const register = <><h2>Agendar visita</h2><p className="muted">Registre data, motivo, localização, foto e assinatura.</p><form className="form" onSubmit={salvar}><ResidentPicker value={form.moradorId} name={form.moradorNome} onSelect={m => setForm(f => ({ ...f, moradorId: m?.id || '', moradorNome: m?.nome || '' }))}/><label>Data e hora<input type="datetime-local" name="dataHora" value={form.dataHora} onChange={up} required/></label><label>Motivo<textarea name="motivo" value={form.motivo} onChange={up} required/></label><label>Foto da visita<input key={reset} type="file" accept="image/*" onChange={foto}/>{form.fotoVisita && <img alt="Foto da visita" className="preview-img" src={form.fotoVisita}/>}</label><button type="button" className="secondary-btn" onClick={gps} disabled={gpsBusy}><MapPin size={18}/> Capturar GPS</button>{gpsStatus && <div role="status" className="notice">{gpsStatus}{form.latitude && <p>{form.latitude}, {form.longitude}</p>}</div>}<div className="field"><strong>Assinatura digital</strong><SignaturePad resetKey={reset} onChange={assinatura => setForm(f => ({ ...f, assinatura }))}/></div><button className="primary-btn" disabled={busy || gpsBusy || photoBusy}>{busy ? 'Salvando...' : 'Salvar visita'}</button></form></>;
    const list = <><h2>Visitas agendadas</h2><SearchBox onSearch={setTerm}/>{!data.loading && !data.items.length && !data.error && <Empty>Nenhuma visita encontrada.</Empty>}<div className="list">{data.items.map(v => <article className="list-item" key={v.id}><strong>{v.moradorNome}</strong><span>{dateLabel(v.dataHora)}</span><span className={`status ${v.status}`}>{v.status}</span><DemoMark record={v}/><p>{v.motivo}</p><VisitDetails visita={v} user={user} onUpdated={data.refresh}/><div className="row-actions">{['pendente', 'realizada', 'cancelada'].map(s => <button key={s} type="button" disabled={changing !== null || s === v.status} onClick={() => status(v.id, s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}</div></article>)}</div><Pager data={data}/></>;
    return <div className="page"><Heading title="Visitas domiciliares" description="Organize os agendamentos e acompanhe o andamento."><button className="primary-btn" onClick={() => { setTab('form'); window.scrollTo({ top: 0 }); }}>Nova visita</button></Heading><Feedback error={error} success={success}/><Workspace tab={tab} setTab={setTab} form={register} list={list} formTitle="Agendar" listTitle="Visitas"/></div>;
}

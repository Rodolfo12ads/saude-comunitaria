import React, { useEffect, useState } from 'react';
import { collection, doc, getDocs, query, where, limit, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Pencil, ChevronDown, ChevronUp, ClipboardPlus } from 'lucide-react';
import { db } from '../firebase';
import { normalizarNome } from '../utils/busca';
import { Feedback, DemoMark, dateLabel } from './UI';

const tipos = ['Triagem', 'Visita domiciliar', 'Orientação de saúde', 'Acompanhamento', 'Encaminhamento', 'Vacinação'];
const triagemInicial = visita => ({ tipo: 'Triagem', data: String(visita.dataHora || '').slice(0, 10), sinaisVitais: '', observacoes: '', encaminhamento: '' });

// A alteração e seu registro de auditoria são gravados na mesma operação.
async function salvarComAuditoria({ user, entidade, id, dados, criar, acao, detalhes }) {
  const batch = writeBatch(db);
  const ref = id ? doc(db, entidade, id) : doc(collection(db, entidade));
  if (criar) batch.set(ref, { ...dados, criadoPor: user.uid, criadoEm: serverTimestamp() });
  else batch.update(ref, { ...dados, atualizadoPor: user.uid, atualizadoEm: serverTimestamp() });
  batch.set(doc(collection(db, 'auditoria')), {
    acao, entidade, entidadeId: ref.id, detalhes,
    usuarioId: user.uid, usuarioNome: user.displayName || user.email || 'Usuário',
    usuarioEmail: user.email || '', criadoEm: serverTimestamp()
  });
  await batch.commit();
  return ref.id;
}

function TriagemForm({ visita, record, user, onClose, onSaved }) {
  const [form, setForm] = useState(() => record ? Object.fromEntries(Object.keys(triagemInicial(visita)).map(k => [k, record[k] ?? ''])) : triagemInicial(visita));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const up = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    if (!form.observacoes.trim() && !form.sinaisVitais.trim() && !form.encaminhamento.trim()) {
      setError('Informe ao menos uma informação de saúde.'); return;
    }
    setBusy(true); setError('');
    try {
      const dados = { ...form };
      if (!record) Object.assign(dados, { moradorId: visita.moradorId, moradorNome: visita.moradorNome, moradorNomeBusca: normalizarNome(visita.moradorNome), visitaId: visita.id, ...(visita.origemTeste || visita.id.startsWith('demo_') || String(visita.moradorId).startsWith('demo_') ? { origemTeste: true } : {}) });
      await salvarComAuditoria({ user, entidade: 'atendimentos', id: record?.id, dados, criar: !record, acao: record ? 'EDITOU_TRIAGEM_VISITA' : 'REGISTROU_TRIAGEM_VISITA', detalhes: { visitaId: visita.id, camposAlterados: Object.keys(form) } });
      onSaved();
    } catch (e) { setError('Não foi possível salvar a triagem: ' + (e.code || e.message)); }
    finally { setBusy(false); }
  }
  return <form className="form history-box" onSubmit={save}>
    <strong>{record ? 'Editar atendimento' : 'Registrar triagem'}</strong>
    <Feedback error={error}/>
    <label>Tipo<select name="tipo" value={form.tipo} onChange={up}>{[...new Set([...tipos, form.tipo])].filter(Boolean).map(t => <option key={t}>{t}</option>)}</select></label>
    <label>Data<input type="date" name="data" required value={form.data} onChange={up}/></label>
    <label>Sinais vitais<input name="sinaisVitais" value={form.sinaisVitais} onChange={up} placeholder="Valores aferidos"/></label>
    <label>Observações<textarea name="observacoes" value={form.observacoes} onChange={up}/></label>
    <label>Encaminhamento<input name="encaminhamento" value={form.encaminhamento} onChange={up}/></label>
    <div className="row-actions"><button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Salvando...' : 'Salvar triagem'}</button><button type="button" disabled={busy} onClick={onClose}>Cancelar</button></div>
  </form>;
}
function Triagens({ visita, user }) {
  const [items, setItems] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [editing, setEditing] = useState(null), [revision, setRevision] = useState(0), [success, setSuccess] = useState('');
  useEffect(() => {
    let live = true;
    setLoading(true); setError('');
    getDocs(query(collection(db, 'atendimentos'), where('visitaId', '==', visita.id), limit(50)))
      .then(s => { if (live) setItems(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => String(b.data || '').localeCompare(String(a.data || '')))); })
      .catch(e => { if (live) setError('Não foi possível consultar a triagem: ' + (e.code || e.message)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [visita.id, revision]);
  const saved = () => { setEditing(null); setSuccess('Triagem salva no histórico de atendimentos.'); setRevision(n => n + 1); };
  return <div className="history-box"><strong>Triagem e atendimentos da visita</strong>
    <Feedback error={error} success={success}/>
    {loading ? <p role="status">Carregando triagem...</p> : !error && !items.length && <p>Nenhuma triagem vinculada a esta visita.</p>}
    {!loading && !error && items.map(a => <div className="visit-triage" key={a.id}>
      <strong>{a.tipo || 'Atendimento'}</strong><small>{dateLabel(a.data)}</small><DemoMark record={a}/>
      <p><b>Sinais vitais:</b> {a.sinaisVitais || 'Não informado'}</p><p><b>Observações:</b> {a.observacoes || 'Não informado'}</p><p><b>Encaminhamento:</b> {a.encaminhamento || 'Não informado'}</p>
      {editing === a.id ? <TriagemForm key={a.id} visita={visita} record={a} user={user} onClose={() => setEditing(null)} onSaved={saved}/> : <button type="button" className="secondary-btn" disabled={editing !== null} onClick={() => { setSuccess(''); setEditing(a.id); }}><Pencil size={15}/> Editar triagem</button>}
    </div>)}
    {!loading && !error && visita.status === 'realizada' && editing === null && <button type="button" className="secondary-btn" onClick={() => { setSuccess(''); setEditing('new'); }}><ClipboardPlus size={16}/> Registrar triagem</button>}
    {editing === 'new' && <TriagemForm visita={visita} user={user} onClose={() => setEditing(null)} onSaved={saved}/>}
    {!loading && !items.length && visita.status !== 'realizada' && <small>Conclua a visita para registrar uma triagem.</small>}
  </div>;
}
export default function VisitDetails({ visita, user, onUpdated }) {
  const [open, setOpen] = useState(false), [editing, setEditing] = useState(false), [form, setForm] = useState({ motivo: visita.motivo || '', dataHora: visita.dataHora || '' }), [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const start = () => { setForm({ motivo: visita.motivo || '', dataHora: visita.dataHora || '' }); setError(''); setSuccess(''); setEditing(true); };
  async function save(e) {
    e.preventDefault(); if (busy || !form.motivo.trim()) return;
    setBusy(true); setError(''); setSuccess('');
    try {
      await salvarComAuditoria({ user, entidade: 'visitas', id: visita.id, dados: { motivo: form.motivo.trim(), dataHora: form.dataHora }, acao: 'EDITOU_VISITA', detalhes: { camposAlterados: ['motivo','dataHora'] } });
      setEditing(false); setSuccess('Visita atualizada.'); onUpdated();
    } catch (e) { setError('Não foi possível editar a visita: ' + (e.code || e.message)); }
    finally { setBusy(false); }
  }
  return <div className="visit-details">
    <div className="row-actions"><button type="button" onClick={() => setOpen(x => !x)} aria-expanded={open}>{open ? <ChevronUp size={16}/> : <ChevronDown size={16}/>} {open ? 'Ocultar detalhes' : 'Exibir detalhes e triagem'}</button>
    <button type="button" aria-label="Editar dados da visita" disabled={editing} onClick={start}><Pencil size={16}/> Editar visita</button></div>
    <Feedback error={error} success={success}/>
    {editing && <form className="form history-box" onSubmit={save}><label>Motivo da visita<textarea required value={form.motivo} onChange={e => setForm(f => ({ ...f, motivo: e.target.value }))}/></label><label>Data e hora<input required type="datetime-local" value={form.dataHora} onChange={e => setForm(f => ({ ...f, dataHora: e.target.value }))}/></label><div className="row-actions"><button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Salvando...' : 'Salvar alterações'}</button><button type="button" disabled={busy} onClick={() => setEditing(false)}>Cancelar</button></div><small>GPS, foto, assinatura, vínculo com o morador e status são preservados.</small></form>}
    {open && <div className="history-box"><strong>Comprovantes da visita</strong>
      {visita.fotoVisita ? <img loading="lazy" alt="Foto da visita" src={visita.fotoVisita} className="thumb"/> : <small>Foto não registrada.</small>}
      {visita.assinatura ? <img loading="lazy" alt="Assinatura" src={visita.assinatura} className="signature-preview"/> : <small>Assinatura não registrada.</small>}
      <small>{visita.latitude ? 'GPS: ' + visita.latitude + ', ' + visita.longitude : 'Localização não registrada.'}</small>
      <Triagens visita={visita} user={user}/>
    </div>}
  </div>;
}

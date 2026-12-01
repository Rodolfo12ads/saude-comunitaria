import { preparePhoto } from '../components/photo';
import React, { useState, useMemo, useEffect } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, where, limit, startAt, endAt, serverTimestamp } from 'firebase/firestore';
import { MapPin, Trash2, UserRound, History } from 'lucide-react';
import { db } from '../firebase';
import { normalizarNome } from '../utils/busca';
import { calcularIdade, formatarCep, formatarDocumento, limparNumeros, validarCNS, validarCPF } from '../utils/validators';
import { registrarAuditoria } from '../services/auditoria';
import usePaged from '../hooks/usePaged';
import { Heading, Feedback, Empty, Workspace, Pager, DemoMark, SearchBox, dateLabel } from '../components/UI';
const initial = () => ({ nome: '', cpfOuCns: '', nascimento: '', telefone: '', cep: '', endereco: '', bairro: '', cidade: '', uf: '', numero: '', complemento: '', condicoes: '', medicamentos: '', vacinas: '', gestante: false, acamado: false, deficiencia: false, tipoDeficiencia: '', observacoes: '', risco: 'baixo', fotoMorador: '' });
function Historico({ morador }) { const constraints = useMemo(() => [where('moradorId', '==', morador.id)], [morador.id]); const a = usePaged('atendimentos', constraints, 10), v = usePaged('visitas', constraints, 10); return <div className="history-box"><strong>Medicamentos</strong><p>{morador.medicamentos || 'Não informado'}</p><strong>Vacinação</strong><p>{morador.vacinas || 'Não informado'}</p><strong>Atendimentos</strong>{!a.loading && !a.items.length && !a.error && <p>Nenhum atendimento.</p>}{a.items.map(x => <p key={x.id}>{dateLabel(x.data)} — {x.tipo}: {x.observacoes}</p>)}<Pager data={a}/><strong>Visitas</strong>{!v.loading && !v.items.length && !v.error && <p>Nenhuma visita.</p>}{v.items.map(x => <p key={x.id}>{dateLabel(x.dataHora)} — {x.status}: {x.motivo}</p>)}<Pager data={v}/></div>; }
export default function Moradores({ user, perfil }) {
    const [form, setForm] = useState(initial), [tab, setTab] = useState('list'), [term, setTerm] = useState(''), [busy, setBusy] = useState(false), [photoBusy, setPhotoBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState(''), [cepError, setCepError] = useState(''), [cepBusy, setCepBusy] = useState(false), [open, setOpen] = useState(null), [reset, setReset] = useState(0);
    const constraints = useMemo(() => { const digits = limparNumeros(term); return /^\d[\d.\s-]*$/.test(term) && [11, 15].includes(digits.length) ? [where('documentoLimpo', '==', digits)] : term ? [orderBy('nomeBusca'), startAt(normalizarNome(term)), endAt(normalizarNome(term) + '\uf8ff')] : [orderBy('nome')]; }, [term]);
    const data = usePaged('moradores', constraints);
    const digits = limparNumeros(form.cpfOuCns);
    const valid = digits.length === 11 ? validarCPF(digits) : digits.length === 15 ? validarCNS(digits) : false;
    useEffect(() => { const cep = limparNumeros(form.cep); setCepError(''); if (cep.length !== 8) {
        setCepBusy(false);
        return;
    } let live = true; const controller = new AbortController(); setCepBusy(true); const timer = setTimeout(async () => { try {
        const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal });
        if (!r.ok)
            throw new Error();
        const d = await r.json();
        if (!live)
            return;
        if (d.erro) {
            setCepError('CEP não encontrado.');
            return;
        }
        setForm(f => limparNumeros(f.cep) === cep ? { ...f, endereco: d.logradouro || '', bairro: d.bairro || '', cidade: d.localidade || '', uf: d.uf || '' } : f);
    }
    catch (e) {
        if (live && e.name !== 'AbortError')
            setCepError('Não foi possível consultar o CEP. Preencha manualmente.');
    }
    finally {
        if (live)
            setCepBusy(false);
    } }, 350); return () => { live = false; clearTimeout(timer); controller.abort(); }; }, [form.cep]);
    function up(e) { const { name, value, checked, type } = e.target; setForm(f => ({ ...f, [name]: name === 'cpfOuCns' ? formatarDocumento(value) : name === 'cep' ? formatarCep(value) : type === 'checkbox' ? checked : value })); }
    async function foto(e) { const file = e.target.files?.[0]; setPhotoBusy(true); setError(''); try {
        const photo = await preparePhoto(file);
        setForm(f => ({ ...f, fotoMorador: photo }));
    }
    catch (e2) {
        e.target.value = '';
        setForm(f => ({ ...f, fotoMorador: '' }));
        setError(e2.message);
    }
    finally {
        setPhotoBusy(false);
    } }
    async function salvar(e) { e.preventDefault(); setError(''); setSuccess(''); if (!valid) {
        setError('Informe um CPF ou CNS válido.');
        return;
    } if (!form.nome.trim()) {
        setError('Informe o nome do morador.');
        return;
    } setBusy(true); try {
        const dup = await getDocs(query(collection(db, 'moradores'), where('documentoLimpo', '==', digits), limit(1)));
        if (!dup.empty) {
            setError('Já existe um morador com este CPF ou CNS.');
            return;
        }
        const r = await addDoc(collection(db, 'moradores'), { ...form, nome: form.nome.trim(), nomeBusca: normalizarNome(form.nome), documentoLimpo: digits, idade: calcularIdade(form.nascimento), criadoPor: user.uid, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() });
        await registrarAuditoria({ user, acao: 'CADASTROU_MORADOR', entidade: 'moradores', entidadeId: r.id, detalhes: { nome: form.nome, documento: digits } });
        setForm(initial());
        setReset(v => v + 1);
        setTab('list');
        setSuccess('Morador cadastrado com sucesso.');
        data.refresh();
    }
    catch (e) {
        setError('Não foi possível salvar: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    async function remover(m) { if (busy || !confirm('Deseja remover este morador? O histórico não será excluído automaticamente.'))
        return; setBusy(true); setError(''); setSuccess(''); try {
        await deleteDoc(doc(db, 'moradores', m.id));
        await registrarAuditoria({ user, acao: 'REMOVEU_MORADOR', entidade: 'moradores', entidadeId: m.id, detalhes: { nome: m.nome } });
        setSuccess('Morador removido.');
        data.refresh();
    }
    catch (e) {
        setError('Não foi possível remover: ' + (e.code || e.message));
    }
    finally {
        setBusy(false);
    } }
    const field = (name, label, opts = {}) => <label className={opts.full ? 'full' : ''}>{label}<input name={name} value={form[name]} onChange={up} type={opts.type || 'text'} inputMode={opts.inputMode} required={opts.required} maxLength={opts.maxLength} placeholder={opts.placeholder}/></label>;
    const register = <><h2>Novo morador</h2><form className="form grid-form" onSubmit={salvar}><div className="section-label full">Identificação</div><label className="full">Foto<input key={reset} type="file" accept="image/*" onChange={foto}/>{form.fotoMorador && <img className="preview-img" src={form.fotoMorador} alt="Foto do morador"/>}</label>{field('nome', 'Nome completo', { full: true, required: true })}<label>CPF ou CNS<input name="cpfOuCns" value={form.cpfOuCns} onChange={up} inputMode="numeric" maxLength={18} required/>{digits.length === 11 || digits.length === 15 ? <small className={valid ? 'success-text' : 'error-text'}>{valid ? 'Documento válido' : 'Documento inválido'}</small> : <small className="caption">CPF (11) ou CNS (15 dígitos)</small>}</label>{field('nascimento', 'Nascimento', { type: 'date' })}{field('telefone', 'Telefone', { type: 'tel' })}<div className="section-label full">Endereço</div><label>CEP<input name="cep" value={form.cep} onChange={up} inputMode="numeric" maxLength={9}/>{cepBusy && <small>Buscando CEP...</small>}{cepError && <small className="error-text">{cepError}</small>}</label>{field('numero', 'Número')}{field('endereco', 'Rua', { full: true })}{field('bairro', 'Bairro')}{field('cidade', 'Cidade')}{field('uf', 'UF', { maxLength: 2 })}{field('complemento', 'Complemento')}<div className="section-label full">Informações de saúde</div>{field('condicoes', 'Condições', { full: true, placeholder: 'Hipertensão, diabetes...' })}{field('medicamentos', 'Medicamentos', { full: true })}<label className="full">Vacinação<textarea name="vacinas" value={form.vacinas} onChange={up}/></label><div className="check-group full">{[['gestante', 'Gestante'], ['acamado', 'Acamado'], ['deficiencia', 'Deficiência']].map(([key, label]) => <label key={key}><input type="checkbox" name={key} checked={form[key]} onChange={up}/>{label}</label>)}</div>{form.deficiencia && field('tipoDeficiencia', 'Tipo de deficiência', { full: true })}<label className="full">Risco<select name="risco" value={form.risco} onChange={up}><option value="baixo">Baixo</option><option value="medio">Médio</option><option value="alto">Alto</option></select></label><label className="full">Observações<textarea name="observacoes" value={form.observacoes} onChange={up}/></label><button className="primary-btn full" disabled={busy || photoBusy || cepBusy}>{busy ? 'Salvando...' : 'Salvar morador'}</button></form></>;
    const list = <><h2>Moradores cadastrados</h2><SearchBox label="Nome ou CPF/CNS" onSearch={t => { setOpen(null); setTerm(t); }}/>{!data.loading && !data.items.length && !data.error && <Empty>Nenhum morador encontrado.</Empty>}<div className="list">{data.items.map(m => <article className="list-item resident" key={m.id}><div><div className="resident-header">{m.fotoMorador ? <img className="avatar" alt="" loading="lazy" src={m.fotoMorador}/> : <span className="avatar empty"><UserRound size={22}/></span>}<div><strong>{m.nome}</strong><small>CPF/CNS: {m.cpfOuCns || 'Não informado'}</small></div></div><p className="caption"><MapPin size={14}/> {[m.endereco, m.numero, m.bairro, m.cidade, m.uf].filter(Boolean).join(', ') || 'Endereço não informado'}</p><div className="chips"><span className={`status ${m.risco}`}>Risco: {m.risco || 'Não informado'}</span>{calcularIdade(m.nascimento) !== null && <span>{calcularIdade(m.nascimento)} anos</span>}{m.gestante && <span>Gestante</span>}{m.acamado && <span>Acamado</span>}{m.deficiencia && <span>Deficiência</span>}<DemoMark record={m}/></div><div className="row-actions"><button type="button" onClick={() => setOpen(v => v === m.id ? null : m.id)}><History size={16}/> {open === m.id ? 'Fechar histórico' : 'Histórico'}</button></div>{open === m.id && <Historico morador={m}/>}</div>{perfil?.perfil === 'admin' && <button type="button" className="icon-btn danger" disabled={busy} onClick={() => remover(m)} aria-label={`Remover ${m.nome}`}><Trash2 size={18}/></button>}</article>)}</div><Pager data={data}/></>;
    return <div className="page"><Heading title="Moradores" description="Cadastro, condições de saúde e histórico individual."><button className="primary-btn" onClick={() => { setTab('form'); window.scrollTo({ top: 0 }); }}>Novo morador</button></Heading><Feedback error={error} success={success}/><Workspace tab={tab} setTab={setTab} form={register} list={list}/></div>;
}

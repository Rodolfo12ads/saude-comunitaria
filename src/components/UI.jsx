import { useLocation } from 'react-router-dom';
import { ModuleIcon } from './BrandIcon';
import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { collection, getDocs, query, orderBy, startAt, endAt, limit } from 'firebase/firestore';
import { db } from '../firebase';
export const fmt = n => Number(n ?? 0).toLocaleString('pt-BR');
export function dateLabel(value) { if (!value)
    return 'Não informado'; if (typeof value?.toDate === 'function')
    return value.toDate().toLocaleString('pt-BR'); if (typeof value === 'string' && /^\d{4}-\d\d-\d\d/.test(value)) {
    const [d, t] = value.split('T');
    return d.split('-').reverse().join('/') + (t ? ' • ' + t.slice(0, 5) : '');
} return String(value); }
export function Heading({ title, description, children }) { const { pathname } = useLocation(); return <header className="page-heading"><div className="sc-heading-brand"><ModuleIcon path={pathname}/><div><div className="eyebrow">Saúde Comunitária</div><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div></div>{children && <div className="heading-actions">{children}</div>}</header>; }
export function Feedback({ error, success }) { return <>{error && <div role="alert" className="error-box"><AlertCircle size={16}/> {error}</div>}{success && <div role="status" className="success-box"><CheckCircle2 size={16}/> {success}</div>}</>; }
export function Empty({ children }) { return <div className="empty-state">{children}</div>; }
export function Workspace({ form, list, formTitle = 'Cadastrar', listTitle = 'Consultar', tab, setTab }) { return <><div className="workspace-tabs" role="tablist" aria-label="Modo da página"><button role="tab" aria-selected={tab === 'form'} onClick={() => setTab('form')}>{formTitle}</button><button role="tab" aria-selected={tab === 'list'} onClick={() => setTab('list')}>{listTitle}</button></div><div className="workspace-grid"><section className="content-card" data-hidden={tab !== 'form'}>{form}</section><section className="content-card" data-hidden={tab !== 'list'}>{list}</section></div></>; }
export function Pager({ data }) { return <><Feedback error={data.error}/>{data.loading && <p className="muted" role="status">Carregando registros...</p>}<div className="pagination"><button type="button" className="secondary-btn" onClick={data.prev} disabled={data.loading || data.page === 0}>Anterior</button><small className="caption">Página {data.page + 1}</small><button type="button" className="secondary-btn" onClick={data.next} disabled={data.loading || !data.hasNext}>Próxima</button></div></>; }
export function DemoMark({ record }) { return (record?.origemTeste || record?.id?.startsWith('demo_') || String(record?.moradorId || '').startsWith('demo_')) ? <span className="status demo">Demonstração</span> : null; }
export function SearchBox({ onSearch, label = 'Pesquisar por nome (início exato)' }) { const [text, setText] = useState(''); return <form className="toolbar" onSubmit={e => { e.preventDefault(); onSearch(text.trim()); }}><input aria-label={label} placeholder={label} value={text} onChange={e => setText(e.target.value)}/><button className="secondary-btn"><Search size={16}/> Buscar</button><button type="button" className="secondary-btn" onClick={() => { setText(''); onSearch(''); }}>Limpar</button></form>; }
export function ResidentPicker({ value, name, onSelect }) {
    const [term, setTerm] = useState(''), [items, setItems] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState('');
    useEffect(() => { let live = true; const t = term.trim(); setItems([]); setError(''); if (t.length < 2) {
        setBusy(false);
        return;
    } setBusy(true); const timer = setTimeout(async () => { try {
        const snap = await getDocs(query(collection(db, 'moradores'), orderBy('nome'), startAt(t), endAt(t + '\uf8ff'), limit(20)));
        if (live)
            setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }
    catch {
        if (live)
            setError('Não foi possível consultar moradores.');
    }
    finally {
        if (live)
            setBusy(false);
    } }, 350); return () => { live = false; clearTimeout(timer); }; }, [term]);
    return <div className="field"><label>Buscar morador<input value={term} onChange={e => setTerm(e.target.value)} placeholder="Ex.: Maria (use a inicial maiúscula)" autoComplete="off"/></label><small className="caption">Digite ao menos 2 letras. Até 20 resultados por busca.</small>{busy && <small role="status">Buscando...</small>}<Feedback error={error}/>{term.trim().length >= 2 && !busy && !error && items.length === 0 && <small className="muted">Nenhum morador encontrado.</small>}<label>Morador selecionado<select required value={value} onChange={e => { const v = e.target.value; const m = items.find(x => x.id === v); onSelect(m || null); }}><option value="">Selecione o morador</option>{value && !items.some(x => x.id === value) && <option value={value}>{name}</option>}{items.map(m => <option key={m.id} value={m.id}>{m.nome} — {m.bairro || 'Sem bairro'}{m.id.startsWith('demo_') ? ' (demo)' : ''} · {m.id.slice(-5)}</option>)}</select></label></div>;
}

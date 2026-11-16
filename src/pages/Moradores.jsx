import React, { useEffect, useState } from "react"; import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp } from "firebase/firestore"; import { db } from "../firebase"; import { MapPin, Trash2, Camera, Syringe, Pill, History } from "lucide-react"; import { arquivoParaBase64, calcularIdade, formatarCep, formatarDocumento, limparNumeros, validarCNS, validarCPF } from "../utils/validators"; import { registrarAuditoria } from "../services/auditoria";
export default function Moradores({ user }) {
    const [moradores, setMoradores] = useState([]); const [atendimentos, setAtendimentos] = useState([]); const [visitas, setVisitas] = useState([]); const [loading, setLoading] = useState(true); const [buscandoCep, setBuscandoCep] = useState(false); const [erroCep, setErroCep] = useState(""); const [erroDocumento, setErroDocumento] = useState(""); const [documentoValido, setDocumentoValido] = useState(false); const [aberto, setAberto] = useState(null); const init = { nome: "", cpfOuCns: "", nascimento: "", telefone: "", cep: "", endereco: "", bairro: "", cidade: "", uf: "", numero: "", complemento: "", condicoes: "", medicamentos: "", vacinas: "", gestante: false, acamado: false, deficiencia: false, tipoDeficiencia: "", observacoes: "", risco: "baixo", fotoMorador: "" }; const [form, setForm] = useState(init);
    function validaDoc(v) { const d = limparNumeros(v); setDocumentoValido(false); if (!d || d.length < 11) { setErroDocumento(""); return } if (d.length === 11) { validarCPF(d) ? (setErroDocumento(""), setDocumentoValido(true)) : setErroDocumento("CPF inválido."); return } if (d.length > 11 && d.length < 15) { setErroDocumento(""); return } if (d.length === 15) { validarCNS(d) ? (setErroDocumento(""), setDocumentoValido(true)) : setErroDocumento("CNS inválido."); return } setErroDocumento("Informe CPF com 11 dígitos ou CNS com 15 dígitos.") }
    async function buscarCep(v) { const cep = limparNumeros(v); if (cep.length !== 8) return; try { setBuscandoCep(true); setErroCep(""); const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`); const d = await r.json(); if (d.erro) { setErroCep("CEP não encontrado."); return } setForm(f => ({ ...f, cep: formatarCep(cep), endereco: d.logradouro || "", bairro: d.bairro || "", cidade: d.localidade || "", uf: d.uf || "" })) } catch (e) { setErroCep("Não foi possível buscar o CEP.") } finally { setBuscandoCep(false) } }
    async function up(e) {
  const { name, value, type, checked, files } = e.target;

  if (name === "fotoMorador") {
    const foto = await arquivoParaBase64(files?.[0]);

    setForm((f) => ({
      ...f,
      fotoMorador: foto,
    }));

    return;
  }

  if (name === "cpfOuCns") {
    const documento = formatarDocumento(value);

    setForm((f) => ({
      ...f,
      cpfOuCns: documento,
    }));

    validaDoc(documento);
    return;
  }

  if (name === "cep") {
    const cepFormatado = formatarCep(value);

    setForm((f) => ({
      ...f,
      cep: cepFormatado,
    }));

    if (limparNumeros(value).length === 8) {
      buscarCep(value);
    }

    return;
  }

  setForm((f) => ({
    ...f,
    [name]: type === "checkbox" ? checked : value,
  }));
}
    async function load() { try { setLoading(true); const m = await getDocs(query(collection(db, "moradores"), orderBy("criadoEm", "desc"))); const a = await getDocs(query(collection(db, "atendimentos"), orderBy("criadoEm", "desc"))); const v = await getDocs(query(collection(db, "visitas"), orderBy("criadoEm", "desc"))); setMoradores(m.docs.map(d => ({ id: d.id, ...d.data() }))); setAtendimentos(a.docs.map(d => ({ id: d.id, ...d.data() }))); setVisitas(v.docs.map(d => ({ id: d.id, ...d.data() }))) } finally { setLoading(false) } }
    async function salvar(e) { e.preventDefault(); try { if (!user?.uid) { alert("Usuário não autenticado."); return } const documento = limparNumeros(form.cpfOuCns); if (!documento) { setErroDocumento("Informe CPF ou CNS."); return } if (documento.length === 11 && !validarCPF(documento)) { setErroDocumento("CPF inválido."); return } if (documento.length === 15 && !validarCNS(documento)) { setErroDocumento("CNS inválido."); return } if (documento.length !== 11 && documento.length !== 15) { setErroDocumento("Informe CPF com 11 dígitos ou CNS com 15 dígitos."); return } if (moradores.some(m => limparNumeros(m.cpfOuCns || "") === documento)) { setErroDocumento("Já existe um morador com este CPF ou CNS."); return } const ref = await addDoc(collection(db, "moradores"), { ...form, documentoLimpo: documento, idade: calcularIdade(form.nascimento), criadoPor: user.uid, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() }); await registrarAuditoria({ user, acao: "CADASTROU_MORADOR", entidade: "moradores", entidadeId: ref.id, detalhes: { nome: form.nome, documento } }); alert("Morador cadastrado com sucesso!"); setForm(init); setErroDocumento(""); setDocumentoValido(false); setErroCep(""); load() } catch (error) { console.error(error); alert(`Erro: ${error.code || error.message}`) } }
    async function remover(id, nome) { if (!confirm("Deseja remover este morador?")) return; await deleteDoc(doc(db, "moradores", id)); await registrarAuditoria({ user, acao: "REMOVEU_MORADOR", entidade: "moradores", entidadeId: id, detalhes: { nome } }); load() } function hist(id) { return { atendimentos: atendimentos.filter(a => a.moradorId === id), visitas: visitas.filter(v => v.moradorId === id) } } useEffect(() => { load() }, []);
    return <div className="page two-columns"><section className="content-card"><h1>Cadastro de Moradores</h1><p className="muted">Cadastro completo com foto, documentos, vacinação, condições e histórico.</p><form onSubmit={salvar} className="form grid-form"><label className="full">Foto do morador<input type="file" name="fotoMorador" accept="image/*" onChange={up} />{form.fotoMorador && <img src={form.fotoMorador} className="preview-img" />}</label><label>Nome completo<input name="nome" value={form.nome} onChange={up} required /></label><label>CPF ou CNS<input name="cpfOuCns" value={form.cpfOuCns} onChange={up} maxLength="18" className={erroDocumento ? "input-error" : ""} required />{erroDocumento && <small className="error-text">❌ {erroDocumento}</small>}{!erroDocumento && documentoValido && <small className="success-text">✅ Documento válido</small>}</label><label>Nascimento<input type="date" name="nascimento" value={form.nascimento} onChange={up} /></label><label>Telefone<input name="telefone" value={form.telefone} onChange={up} /></label><label>CEP<input name="cep" value={form.cep} onChange={up} maxLength="9" />{buscandoCep && <small className="muted">Buscando...</small>}{erroCep && <small className="error-text">{erroCep}</small>}</label><label>Número<input name="numero" value={form.numero} onChange={up} /></label><label className="full">Rua<input name="endereco" value={form.endereco} onChange={up} /></label><label>Bairro<input name="bairro" value={form.bairro} onChange={up} /></label><label>Cidade<input name="cidade" value={form.cidade} onChange={up} /></label><label>UF<input name="uf" value={form.uf} onChange={up} maxLength="2" /></label><label>Complemento<input name="complemento" value={form.complemento} onChange={up} /></label><label>Condições<input name="condicoes" value={form.condicoes} onChange={up} placeholder="hipertensão, diabetes" /></label><label>Medicamentos<input name="medicamentos" value={form.medicamentos} onChange={up} /></label><label className="full">Vacinação<textarea name="vacinas" value={form.vacinas} onChange={up} /></label><div className="check-group full"><label><input type="checkbox" name="gestante" checked={form.gestante} onChange={up} /> Gestante</label><label><input type="checkbox" name="acamado" checked={form.acamado} onChange={up} /> Acamado</label><label><input type="checkbox" name="deficiencia" checked={form.deficiencia} onChange={up} /> Deficiência</label></div>{form.deficiencia && <label className="full">Tipo deficiência<input name="tipoDeficiencia" value={form.tipoDeficiencia} onChange={up} /></label>}<label>Risco<select name="risco" value={form.risco} onChange={up}><option value="baixo">Baixo</option><option value="medio">Médio</option><option value="alto">Alto</option></select></label><label className="full">Observações<textarea name="observacoes" value={form.observacoes} onChange={up} /></label><button className="primary-btn full">Salvar morador</button></form></section><section className="content-card"><h2>Moradores cadastrados</h2>{loading ? <p className="muted">Carregando...</p> : moradores.length === 0 ? <p className="muted">Nenhum morador.</p> : <div className="list">{moradores.map(m => { const h = hist(m.id); return <div className="list-item resident" key={m.id}><div><div className="resident-header">{m.fotoMorador ? <img src={m.fotoMorador} className="avatar" /> : <div className="avatar empty"><Camera size={18} /></div>}<div><strong>{m.nome}</strong><small>CPF/CNS: {m.cpfOuCns}</small></div></div><span><MapPin size={14} />{m.endereco ? `${m.endereco}${m.numero ? `, ${m.numero}` : ""}${m.bairro ? ` - ${m.bairro}` : ""}${m.cidade ? `, ${m.cidade}` : ""}${m.uf ? `/${m.uf}` : ""}` : "Endereço não informado"}</span><div className="chips"><span>Risco: {m.risco}</span>{calcularIdade(m.nascimento) !== null && <span>{calcularIdade(m.nascimento)} anos</span>}{m.gestante && <span>Gestante</span>}{m.acamado && <span>Acamado</span>}{m.deficiencia && <span>Deficiência</span>}</div><div className="row-actions"><button type="button" onClick={() => setAberto(aberto === m.id ? null : m.id)}><History size={15} /> Histórico</button></div>{aberto === m.id && <div className="history-box"><strong><Pill size={15} /> Medicamentos</strong><p>{m.medicamentos || "Não informado."}</p><strong><Syringe size={15} /> Vacinação</strong><p>{m.vacinas || "Não informado."}</p><strong>Atendimentos</strong>{h.atendimentos.length === 0 ? <p>Nenhum atendimento.</p> : h.atendimentos.map(a => <p key={a.id}>• {a.data} — {a.tipo}: {a.observacoes}</p>)}<strong>Visitas</strong>{h.visitas.length === 0 ? <p>Nenhuma visita.</p> : h.visitas.map(v => <p key={v.id}>• {v.dataHora} — {v.status}: {v.motivo}</p>)}</div>}</div><button className="icon-btn danger" onClick={() => remover(m.id, m.nome)}><Trash2 size={17} /></button></div> })}</div>}</section></div>
}

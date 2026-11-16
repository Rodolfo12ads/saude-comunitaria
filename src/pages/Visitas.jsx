import React,{useEffect,useState}from"react";import{addDoc,collection,doc,getDocs,orderBy,query,serverTimestamp,updateDoc}from"firebase/firestore";import{db}from"../firebase";import{arquivoParaBase64,dataHoraLocalISO}from"../utils/validators";import{registrarAuditoria}from"../services/auditoria";import SignaturePad from"../components/SignaturePad";
export default function Visitas({user}){const[moradores,setMoradores]=useState([]);const[visitas,setVisitas]=useState([]);const[gpsStatus,setGpsStatus]=useState("");const init={moradorId:"",moradorNome:"",dataHora:dataHoraLocalISO(),motivo:"",status:"pendente",latitude:"",longitude:"",fotoVisita:"",assinatura:""};const[form,setForm]=useState(init);
async function up(e) {
  const { name, value, files } = e.target;

  if (name === "fotoVisita") {
    const foto = await arquivoParaBase64(files?.[0]);

    setForm((f) => ({
      ...f,
      fotoVisita: foto,
    }));

    return;
  }

  if (name === "moradorId") {
    const morador = moradores.find((m) => m.id === value);

    setForm((f) => ({
      ...f,
      moradorId: value,
      moradorNome: morador?.nome || "",
    }));

    return;
  }

  setForm((f) => ({
    ...f,
    [name]: value,
  }));
}
function gps(){if(!navigator.geolocation){setGpsStatus("GPS não suportado.");return}setGpsStatus("Capturando localização...");navigator.geolocation.getCurrentPosition(p=>{setForm(f=>({...f,latitude:String(p.coords.latitude),longitude:String(p.coords.longitude)}));setGpsStatus("Localização capturada.")},()=>setGpsStatus("Não foi possível capturar GPS."),{enableHighAccuracy:true,timeout:10000})}async function load(){const m=await getDocs(query(collection(db,"moradores"),orderBy("nome")));setMoradores(m.docs.map(d=>({id:d.id,...d.data()})));const v=await getDocs(query(collection(db,"visitas"),orderBy("criadoEm","desc")));setVisitas(v.docs.map(d=>({id:d.id,...d.data()})))}async function salvar(e){e.preventDefault();const ref=await addDoc(collection(db,"visitas"),{...form,criadoPor:user.uid,criadoEm:serverTimestamp()});await registrarAuditoria({user,acao:"AGENDOU_VISITA",entidade:"visitas",entidadeId:ref.id,detalhes:{moradorNome:form.moradorNome,motivo:form.motivo}});setForm(init);setGpsStatus("");load()}async function status(id,s){await updateDoc(doc(db,"visitas",id),{status:s});await registrarAuditoria({user,acao:"ALTEROU_STATUS_VISITA",entidade:"visitas",entidadeId:id,detalhes:{status:s}});load()}useEffect(()=>{load()},[]);return <div className="page two-columns"><section className="content-card"><h1>Agendamento de Visitas</h1><p className="muted">Com GPS, data/hora automática, foto e assinatura digital.</p><form onSubmit={salvar} className="form"><label>Morador<select name="moradorId" value={form.moradorId} onChange={up} required><option value="">Selecione</option>{moradores.map(m=><option key={m.id} value={m.id}>{m.nome}</option>)}</select></label><label>Data e hora<input type="datetime-local" name="dataHora" value={form.dataHora} onChange={up} required/></label><label>Motivo<textarea name="motivo" value={form.motivo} onChange={up} required/></label><label>Foto da visita<input type="file" name="fotoVisita" accept="image/*" onChange={up}/>{form.fotoVisita&&<img src={form.fotoVisita} className="preview-img"/>}</label><div><button type="button" className="secondary-btn" onClick={gps}>Capturar GPS</button>{gpsStatus&&<p className="muted">{gpsStatus}</p>}{form.latitude&&<p className="muted">Lat: {form.latitude} | Long: {form.longitude}</p>}</div><label>Assinatura digital<SignaturePad onChange={assinatura=>setForm(f=>({...f,assinatura}))}/></label><button className="primary-btn">Salvar visita</button></form></section><section className="content-card"><h2>Visitas agendadas</h2>{visitas.length===0?<p className="muted">Nenhuma visita.</p>:<div className="list">{visitas.map(v=><div className="list-item" key={v.id}><strong>{v.moradorNome}</strong><span>{v.dataHora}</span><small>{v.motivo}</small>{v.fotoVisita&&<img src={v.fotoVisita} className="thumb"/>}{v.assinatura&&<img src={v.assinatura} className="signature-preview"/>}{v.latitude&&<small>GPS: {v.latitude}, {v.longitude}</small>}<div className="row-actions"><button onClick={()=>status(v.id,"pendente")}>Pendente</button><button onClick={()=>status(v.id,"realizada")}>Realizada</button><button onClick={()=>status(v.id,"cancelada")}>Cancelada</button></div><span className={`status ${v.status}`}>{v.status}</span></div>)}</div>}</section></div>}

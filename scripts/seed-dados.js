import { readFileSync } from "node:fs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { initializeApp } from "firebase/app";
import { normalizarNome } from "../src/utils/busca.js";
import { validarCPF } from "../src/utils/validators.js";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import {
  collection, doc, getFirestore, writeBatch, serverTimestamp, getDoc, getDocs, query, orderBy, documentId, startAt, endAt, limit, startAfter
} from "firebase/firestore";

// Lê .env.local sem exigir instalação de dotenv.
function readEnvFile(path = ".env.local") {
  let raw = "";
  try { raw = readFileSync(path, "utf8"); } catch {}
  const values = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    values[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2").trim();
  }
  return values;
}
const env = { ...readEnvFile(), ...process.env };
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
for (const [key, value] of Object.entries(config)) {
  if (!value) throw new Error(`Configuração Firebase ausente: ${key}. Confira seu .env.local.`);
}
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);

const COUNTS = process.argv.includes("--full") ? { moradores: 10000, visitas: 30000, atendimentos: 30000 } : { moradores: 100, visitas: 300, atendimentos: 300 };
const PREFIX = "demo_";
const BATCH_SIZE = 400;

const firstNames = ["Ana","Maria","João","José","Antônio","Francisca","Pedro","Paulo","Mariana","Lucas","Gabriela","Carlos","Juliana","Rafael","Fernanda","Marcos","Beatriz","Roberto","Camila","Eduardo","Patrícia","Mateus","Aline","Fernando","Sônia","Luiz","Cláudia","Bruno","Helena","Diego"];
const lastNames = ["Silva","Santos","Oliveira","Souza","Pereira","Costa","Rodrigues","Almeida","Nascimento","Lima","Araújo","Fernandes","Carvalho","Gomes","Martins","Rocha","Ribeiro","Alves","Monteiro","Mendes"];
const streets = ["Rua das Flores","Rua São José","Avenida Brasil","Rua Tiradentes","Rua Sete de Setembro","Rua Minas Gerais","Rua das Acácias","Rua Boa Vista","Rua Santa Rita","Rua dos Ipês"];
const neighborhoods = ["Centro","Jardim América","Vila Betânia","Santos Reis","Jardim São Carlos","Pinheirinho","Vista Grande","Santa Luzia","Novo Horizonte","Aparecida"];
const conditions = ["Hipertensão","Diabetes","Hipertensão, diabetes","Asma","Nenhuma condição relatada","Colesterol elevado","Hipertensão"];
const medicines = ["Losartana","Metformina","Uso contínuo não informado","Nenhum medicamento informado","Acompanhamento na unidade"];
const types = ["Visita domiciliar","Orientação de saúde","Triagem","Acompanhamento","Encaminhamento","Vacinação"];
const motives = ["Acompanhamento de rotina","Verificação de pressão arterial","Orientação preventiva","Acompanhamento de vacinação","Atualização cadastral","Acompanhamento familiar"];
const notes = ["Acompanhamento de rotina registrado.","Morador orientado sobre acompanhamento na unidade.","Orientações de prevenção e autocuidado.","Atualização das informações de saúde."];

function rng(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const random = rng(30112026);
const pick = (arr) => arr[Math.floor(random() * arr.length)];
const pad = (n, size=5) => String(n).padStart(size, "0");
const dateBetween = (start, end) => new Date(start.getTime() + random() * (end.getTime()-start.getTime()));
const isoDate = (d) => d.toISOString().slice(0,10);
const dateTime = (d) => `${isoDate(d)}T${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
const ageBirth = () => {
  const age = 1 + Math.floor(random() * 94);
  const now = new Date();
  const d = new Date(now.getFullYear() - age, Math.floor(random()*12), 1 + Math.floor(random()*27));
  return { date: isoDate(d), age };
};
function nameFor(i) {
  return `${pick(firstNames)} ${pick(lastNames)} ${pick(lastNames)}`;
}
function cpfDemonstracao(i) { const base = String(i).padStart(9, '0'); const cpf = base + '00'; return validarCPF(cpf) ? base + '01' : cpf; }
function makeResident(i, uid) {
  const {date, age} = ageBirth();
  const cond = pick(conditions);
  const nome = nameFor(i);
  const deficiencia = random() < 0.06;
  return {
    nome, nomeBusca: normalizarNome(nome),
    origemTeste: true,
    cpfOuCns: cpfDemonstracao(i),
    documentoLimpo: cpfDemonstracao(i),
    nascimento: date,
    idade: age,
    telefone: "",
    cep: "00000-000",
    endereco: streets[(i - 1) % streets.length],
    bairro: pick(neighborhoods),
    cidade: "Alfenas",
    uf: "MG",
    numero: String(1 + Math.floor(random()*900)),
    complemento: "",
    condicoes: cond === "Nenhuma condição relatada" ? "" : cond,
    medicamentos: pick(medicines),
    vacinas: "Situação vacinal a verificar",
    gestante: age >= 15 && age <= 45 && random() < 0.035,
    acamado: age >= 60 && random() < 0.04,
    deficiencia,
    tipoDeficiencia: deficiencia ? "Não especificada" : "",
    observacoes: "Acompanhamento pela equipe de saúde.",
    risco: random() < 0.12 ? "alto" : random() < 0.35 ? "medio" : "baixo",
    fotoMorador: "",
    criadoPor: uid,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  };
}

async function commitItems(items, collectionName, total) {
  let batch = writeBatch(db);
  let count = 0;
  let inBatch = 0;
  for (const item of items) {
    const ref = doc(collection(db, collectionName), item.id);
    if (item.delete) batch.delete(ref);
    else batch.set(ref, item.data);
    count++;
    inBatch++;
    if (inBatch >= BATCH_SIZE) {
      await batch.commit();
      batch = writeBatch(db);
      inBatch = 0;
      console.log(`${collectionName}: ${Math.min(count,total).toLocaleString("pt-BR")} / ${total.toLocaleString("pt-BR")}`);
    }
  }
  if (inBatch) await batch.commit();
  console.log(`${collectionName}: concluído (${count.toLocaleString("pt-BR")}).`);
}

async function seed(uid) {
  console.log("Gerando moradores...");
  const residents = Array.from({length: COUNTS.moradores}, (_,i) => makeResident(i+1, uid));
  const residentIds = residents.map((_,i) => `${PREFIX}morador_${pad(i+1)}`);
  await commitItems(residents.map((data,i) => ({id:residentIds[i],data})), "moradores", residents.length);

  console.log("Gerando visitas e atendimentos vinculados aos moradores...");
  const visits = [];
  const attendances = [];
  const start = new Date("2025-01-01T08:00:00");
  const end = new Date("2026-11-30T17:00:00");
  for (let i=1; i<=COUNTS.visitas; i++) {
    const index = Math.floor(random()*residents.length);
    const resident = residents[index];
    const d = dateBetween(start,end);
    const status = pick(["realizada","realizada","realizada","pendente","cancelada"]);
    visits.push({
      id: `${PREFIX}visita_${pad(i)}`,
      data: {
        moradorId: residentIds[index],
        moradorNome: resident.nome,
        moradorNomeBusca: normalizarNome(resident.nome),
        dataHora: dateTime(d),
        motivo: pick(motives),
        status,
        latitude: "",
        longitude: "",
        fotoVisita: "",
        assinatura: "",
        criadoPor: uid,
        criadoEm: serverTimestamp(),
        origemTeste: true
      }
    });
    const aDate = new Date(d.getTime() + Math.floor(random()*4*24*60*60*1000));
    attendances.push({
      id: `${PREFIX}atendimento_${pad(i)}`,
      data: {
        moradorId: residentIds[index],
        moradorNome: resident.nome,
        moradorNomeBusca: normalizarNome(resident.nome),
        ...(status === "realizada" ? { visitaId: `${PREFIX}visita_${pad(i)}` } : {}),
        tipo: pick(types),
        data: isoDate(aDate),
        observacoes: pick(notes),
        encaminhamento: random() < 0.18 ? "Encaminhamento para unidade de saúde" : "",
        sinaisVitais: random() < 0.5 ? "PA: 120/80 mmHg" : "",
        criadoPor: uid,
        criadoEm: serverTimestamp(),
        origemTeste: true
      }
    });
  }
  await commitItems(visits, "visitas", visits.length);
  await commitItems(attendances, "atendimentos", attendances.length);
  console.log("Carga fictícia concluída. Os registros usam IDs com prefixo demo_.");
}

async function corrigirNomes() {
  for (const [name, stem, field] of [["moradores", "morador", "nome"], ["visitas", "visita", "moradorNome"], ["atendimentos", "atendimento", "moradorNome"]]) {
    const prefix = `demo_${stem}_`;
    let cursor = null;
    let total = 0;
    while (true) {
      const constraints = [orderBy(documentId()), cursor ? startAfter(cursor) : startAt(prefix), endAt(prefix + "\uf8ff"), limit(BATCH_SIZE)];
      const snap = await getDocs(query(collection(db, name), ...constraints));
      if (snap.empty) break;
      const batch = writeBatch(db);
      let count = 0;
      for (const item of snap.docs) {
        const data = item.data();
        if (!new RegExp(`^demo_${stem}_[0-9]{5}$`).test(item.id)) continue;
        if (name === "moradores" ? !/^TESTE-[0-9]+$/.test(data.documentoLimpo || "") : data.origemTeste !== true) continue;
        const old = data[field];
        if (typeof old !== "string" || !/^TESTE\s*-\s*/i.test(old)) continue;
        const clean = old.replace(/^TESTE\s*-\s*/i, "").trim();
        if (!clean) continue;
        batch.update(item.ref, { [field]: clean, origemTeste: true });
        count++;
      }
      if (count) await batch.commit();
      total += count;
      cursor = snap.docs[snap.docs.length - 1];
      console.log(`${name}: ${total} nomes corrigidos`);
      if (snap.size < BATCH_SIZE) break;
    }
  }
  console.log("Correção concluída.");
}


async function atualizarDados() {
  const visitMap = new Map();
  const stamp = /^(?:TESTE\s*-\s*)/i;
  for (const [name, stem, field, indexField] of [["moradores","morador","nome","nomeBusca"],["visitas","visita","moradorNome","moradorNomeBusca"],["atendimentos","atendimento","moradorNome","moradorNomeBusca"]]) {
    let cursor = null, total = 0, scanned = 0;
    for (;;) {
      const snap = await getDocs(query(collection(db,name),orderBy(documentId()),...(cursor ? [startAfter(cursor)] : []),limit(BATCH_SIZE)));
      if (snap.empty) break;
      const batch = writeBatch(db);
      let changed = 0;
      for (const item of snap.docs) {
        const d = item.data(), patch = {};
        const match = item.id.match(new RegExp('^demo_' + stem + '_(\\d{5})
  // IDs fixos: apaga apenas os documentos criados por este script.
  for (const [name, count, stem] of [
    ["visitas", COUNTS.visitas, "visita"],
    ["atendimentos", COUNTS.atendimentos, "atendimento"],
    ["moradores", COUNTS.moradores, "morador"],
  ]) {
    console.log(`Removendo ${name} de teste...`);
    const items = Array.from({length:count}, (_,i) => ({
      id: `${PREFIX}${stem}_${pad(i+1)}`, delete: true
    }));
    await commitItems(items, name, count);
  }
  console.log("Registros fictícios removidos.");
}

const rl = readline.createInterface({input, output});
try {
  console.log(`Projeto Firebase: ${config.projectId}. Use somente ambiente de teste.`);
  const email = await rl.question("E-mail do administrador aprovado no app: ");
  const password = await rl.question("Senha: ");
  const mode = (process.argv[2] || "seed").toLowerCase();
  if (!["seed","cleanup","corrigir-nomes","atualizar-dados"].includes(mode)) throw new Error("Use: node scripts/seed-dados.js seed, cleanup, corrigir-nomes ou atualizar-dados");
  if (mode === "seed") {
    console.log(`ATENÇÃO: serão gravados ${Object.values(COUNTS).reduce((a,b)=>a+b,0)} documentos de teste no projeto ${config.projectId}.`);
    const confirm = await rl.question("Digite GERAR para continuar: ");
    if (confirm !== "GERAR") { console.log("Operação cancelada."); process.exit(0); }
  } else if (mode === "atualizar-dados") {
    console.log("Atualiza índices de busca em todos os registros e melhora somente os campos de demonstração identificados. Não apaga documentos.");
    const confirm = await rl.question("Digite ATUALIZAR para continuar: ");
    if (confirm !== "ATUALIZAR") { console.log("Operação cancelada."); process.exit(0); }
  } else if (mode === "corrigir-nomes") {
    const confirm = await rl.question("Digite CORRIGIR para atualizar os nomes fictícios: ");
    if (confirm !== "CORRIGIR") { console.log("Operação cancelada."); process.exit(0); }
  } else {
    console.log("ATENÇÃO: serão apagados somente documentos com IDs demo_ definidos neste script.");
    const confirm = await rl.question("Digite EXCLUIR para continuar: ");
    if (confirm !== "EXCLUIR") { console.log("Operação cancelada."); process.exit(0); }
  }
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = (await getDoc(doc(db, "users", credential.user.uid))).data();
  if (!profile || profile.perfil !== "admin" || profile.ativo !== true || profile.aprovado !== true) throw new Error("Conta sem perfil administrador ativo e aprovado.");
  await (mode === "seed" ? seed(credential.user.uid) : mode === "corrigir-nomes" ? corrigirNomes() : mode === "atualizar-dados" ? atualizarDados() : cleanup());
} catch (error) {
  console.error("Falha na operação:", error.code || "", error.message || error);
  process.exitCode = 1;
} finally {
  await signOut(auth).catch(() => {});
  rl.close();
}
));
        const demo = Boolean(match && (d.origemTeste === true || (name === "moradores" && /^TESTE-\d+$/.test(d.documentoLimpo || ""))));
        const i = match ? Number(match[1]) : 0;
        let nome = String(d[field] || "");
        if (demo) {
          const clean = nome.replace(stamp, "").trim();
          if (clean && clean !== nome) { patch[field] = clean; nome = clean; }
          if (d.origemTeste !== true) patch.origemTeste = true;
          if (name === "moradores") {
            if (/^TESTE-\d+$/.test(d.documentoLimpo || "") && /^TESTE-\d+$/.test(d.cpfOuCns || "")) {
              const cpf = cpfDemonstracao(i);
              patch.cpfOuCns = cpf; patch.documentoLimpo = cpf;
            }
            if (/^Endereço fictício \d+$/i.test(d.endereco || "")) patch.endereco = streets[(i - 1) % streets.length];
            if (typeof d.medicamentos === "string" && /\(registro fictício\)/i.test(d.medicamentos)) patch.medicamentos = d.medicamentos.replace(/\s*\(registro fictício\)/gi, "");
            if (d.vacinas === "REGISTRO FICTÍCIO — calendário vacinal demonstrativo") patch.vacinas = "Situação vacinal a verificar";
            if (d.tipoDeficiencia === "Informação fictícia para teste") patch.tipoDeficiencia = d.deficiencia ? "Não especificada" : "";
            if (d.observacoes === "DADO FICTÍCIO — não utilizar para atendimento real.") patch.observacoes = "Acompanhamento pela equipe de saúde.";
          } else if (name === "visitas") {
            visitMap.set(i, { id: item.id, moradorId: d.moradorId, status: d.status });
          } else if (name === "atendimentos") {
            if (["Registro demonstrativo para teste do sistema.","Dados simulados, sem validade clínica.","Atendimento fictício para validação de relatórios."].includes(d.observacoes)) patch.observacoes = notes[(i - 1) % notes.length];
            if (d.encaminhamento === "Encaminhamento demonstrativo para unidade de saúde") patch.encaminhamento = "Encaminhamento para unidade de saúde";
            if (d.sinaisVitais === "PA simulada 120x80; dados sem validade clínica") patch.sinaisVitais = "PA: 120/80 mmHg";
            const visita = visitMap.get(i);
            if (!d.visitaId && visita?.status === "realizada" && visita.moradorId === d.moradorId) patch.visitaId = visita.id;
          }
        }
        const index = normalizarNome(nome);
        if (d[indexField] !== index) patch[indexField] = index;
        if (Object.keys(patch).length) { batch.update(item.ref,patch); changed++; }
      }
      if (changed) await batch.commit();
      total += changed; scanned += snap.size;
      cursor = snap.docs[snap.docs.length - 1];
      console.log(name + ": " + scanned + " lidos; " + total + " atualizados.");
      if (snap.size < BATCH_SIZE) break;
    }
  }
  console.log("Atualização concluída. Os registros demonstrativos continuam identificados; nenhum documento foi excluído.");
}

async function cleanup() {
  // IDs fixos: apaga apenas os documentos criados por este script.
  for (const [name, count, stem] of [
    ["visitas", COUNTS.visitas, "visita"],
    ["atendimentos", COUNTS.atendimentos, "atendimento"],
    ["moradores", COUNTS.moradores, "morador"],
  ]) {
    console.log(`Removendo ${name} de teste...`);
    const items = Array.from({length:count}, (_,i) => ({
      id: `${PREFIX}${stem}_${pad(i+1)}`, delete: true
    }));
    await commitItems(items, name, count);
  }
  console.log("Registros fictícios removidos.");
}

const rl = readline.createInterface({input, output});
try {
  console.log(`Projeto Firebase: ${config.projectId}. Use somente ambiente de teste.`);
  const email = await rl.question("E-mail do administrador aprovado no app: ");
  const password = await rl.question("Senha: ");
  const mode = (process.argv[2] || "seed").toLowerCase();
  if (!["seed","cleanup","corrigir-nomes"].includes(mode)) throw new Error("Use: node scripts/seed-dados.js seed ou cleanup");
  if (mode === "seed") {
    console.log(`ATENÇÃO: serão gravados ${Object.values(COUNTS).reduce((a,b)=>a+b,0)} documentos de teste no projeto ${config.projectId}.`);
    const confirm = await rl.question("Digite GERAR para continuar: ");
    if (confirm !== "GERAR") { console.log("Operação cancelada."); process.exit(0); }
  } else if (mode === "corrigir-nomes") {
    const confirm = await rl.question("Digite CORRIGIR para atualizar os nomes fictícios: ");
    if (confirm !== "CORRIGIR") { console.log("Operação cancelada."); process.exit(0); }
  } else {
    console.log("ATENÇÃO: serão apagados somente documentos com IDs demo_ definidos neste script.");
    const confirm = await rl.question("Digite EXCLUIR para continuar: ");
    if (confirm !== "EXCLUIR") { console.log("Operação cancelada."); process.exit(0); }
  }
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = (await getDoc(doc(db, "users", credential.user.uid))).data();
  if (!profile || profile.perfil !== "admin" || profile.ativo !== true || profile.aprovado !== true) throw new Error("Conta sem perfil administrador ativo e aprovado.");
  await (mode === "seed" ? seed(credential.user.uid) : mode === "corrigir-nomes" ? corrigirNomes() : cleanup());
} catch (error) {
  console.error("Falha na operação:", error.code || "", error.message || error);
  process.exitCode = 1;
} finally {
  await signOut(auth).catch(() => {});
  rl.close();
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, query, where, getCountFromServer, getDocs, limit, startAfter, orderBy, documentId } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { calcularIdade } from '../utils/validators';
const count = async (name, ...filters) => (await getCountFromServer(query(collection(db, name), ...filters))).data().count;
// Campos de condições são texto livre: leitura em blocos para manter a contagem correta.
async function residents() { let cursor = null, idosos = 0, hipertensos = 0, diabeticos = 0; for (;;) {
    const s = await getDocs(query(collection(db, 'moradores'), orderBy(documentId()), ...(cursor ? [startAfter(cursor)] : []), limit(500)));
    for (const d of s.docs) {
        const m = d.data();
        if (calcularIdade(m.nascimento) >= 60)
            idosos++;
        const c = String(m.condicoes || '').toLowerCase();
        if (c.includes('hipertens'))
            hipertensos++;
        if (c.includes('diabet'))
            diabeticos++;
    }
    if (s.size < 500)
        break;
    cursor = s.docs.at(-1);
} return { idosos, hipertensos, diabeticos }; }
let cached = null;
let generation = 0;
const pending = new Map();
const TTL = 60000;
export async function fetchMetrics(force = false) { const uid = auth.currentUser?.uid; const g = generation; if (!uid)
    throw new Error('Sessão indisponível'); if (!force && cached?.uid === uid && Date.now() - cached.time < TTL)
    return cached.data; const key = uid + ":" + g; if (pending.has(key))
    return pending.get(key); const inflight = (async () => { const [moradores, demonstracao, gestantes, altoRisco, acamados, deficiencia, atendimentos, visitasPendentes, visitasRealizadas, visitasCanceladas, alertas, m] = await Promise.all([count('moradores'), count('moradores', where('origemTeste', '==', true)), count('moradores', where('gestante', '==', true)), count('moradores', where('risco', '==', 'alto')), count('moradores', where('acamado', '==', true)), count('moradores', where('deficiencia', '==', true)), count('atendimentos'), count('visitas', where('status', '==', 'pendente')), count('visitas', where('status', '==', 'realizada')), count('visitas', where('status', '==', 'cancelada')), count('alertas'), residents()]); const data = { moradores, demonstracao, gestantes, altoRisco, acamados, deficiencia, atendimentos, visitasPendentes, visitasRealizadas, visitasCanceladas, alertas, ...m }; if (auth.currentUser?.uid === uid && generation === g)
    cached = { uid, time: Date.now(), data }; return data; })().finally(() => { pending.delete(key); }); pending.set(key, inflight); return inflight; }
// Cache curto apenas em memória. Limpar em logout ou mudança de usuário.
export function clearMetrics() { cached = null; generation++; }
export function useMetrics() { const [data, setData] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(true); const seq = useRef(0); const load = useCallback(async (force = false) => { const i = ++seq.current; setLoading(true); setError(''); try {
    const m = await fetchMetrics(force);
    if (i === seq.current)
        setData(m);
}
catch (e) {
    if (i === seq.current)
        setError('Não foi possível calcular os indicadores: ' + (e.code || e.message));
}
finally {
    if (i === seq.current)
        setLoading(false);
} }, []); useEffect(() => { load(); return () => { seq.current++; }; }, [load]); return { data, error, loading, reload: () => load(true) }; }

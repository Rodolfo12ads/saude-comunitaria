import React, { useState } from 'react';
import { collection, getDocs, query, orderBy, documentId, limit, startAfter } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { Download, Database } from 'lucide-react';
import { db } from '../firebase';
import { registrarAuditoria } from '../services/auditoria';
import { baixarJSON } from '../utils/validators';
import { Heading, Feedback } from '../components/UI';
const names = ['moradores', 'atendimentos', 'visitas', 'alertas', 'users', 'auditoria'];
export default function Backup({ user }) { const [busy, setBusy] = useState(false), [done, setDone] = useState(0), [message, setMessage] = useState(''), [error, setError] = useState(''), [success, setSuccess] = useState(''); const native = Capacitor.isNativePlatform(); async function generate() { if (busy || native)
    return; if (!confirm('Confirma a exportação dos dados? Guarde o arquivo em um local seguro e restrito.'))
    return; setBusy(true); setDone(0); setError(''); setSuccess(''); try {
    const data = { geradoEm: new Date().toISOString() };
    for (const [i, name] of names.entries()) {
        setMessage(`Exportando ${name} (${i + 1}/${names.length})`);
        data[name] = [];
        let cursor = null;
        for (;;) {
            const snap = await getDocs(query(collection(db, name), orderBy(documentId()), ...(cursor ? [startAfter(cursor)] : []), limit(300)));
            data[name].push(...snap.docs.map(d => ({ id: d.id, ...d.data() })));
            if (snap.size < 300)
                break;
            cursor = snap.docs.at(-1);
        }
        setDone(i + 1);
    }
    baixarJSON(`backup-saude-comunitaria-${Date.now()}.json`, data);
    await registrarAuditoria({ user, acao: 'GEROU_BACKUP', entidade: 'backup', detalhes: { colecoes: names } });
    setSuccess('Arquivo enviado ao navegador para download. Confira a pasta de downloads.');
}
catch (e) {
    setError('Não foi possível gerar o backup: ' + (e.code || e.message));
}
finally {
    setBusy(false);
    setMessage('');
} } return <div className="page"><Heading title="Backup" description="Exportação administrativa dos dados do sistema."/><section className="content-card backup-panel"><Database size={38} color="#087f78"/><h2>Exportar dados em JSON</h2><p className="muted">Inclui moradores, atendimentos, visitas, alertas, usuários e auditoria. Não é uma cópia das senhas do Firebase Authentication nem uma restauração automática.</p><div className="notice">O arquivo contém dados pessoais e de saúde. Armazene-o somente em local autorizado e protegido. A exportação completa pode consumir memória e leituras do Firestore.</div>{native ? <div className="notice">A exportação completa deve ser feita no navegador do computador. O Android ainda não possui um mecanismo nativo de armazenamento seguro para este arquivo.</div> : <button className="primary-btn" onClick={generate} disabled={busy}><Download size={19}/>{busy ? 'Exportando...' : 'Baixar backup JSON'}</button>}{busy && <><p role="status">{message}</p><div className="meter" role="progressbar" aria-valuenow={done} aria-valuemax={names.length} aria-label="Coleções exportadas"><div style={{ width: `${done / names.length * 100}%` }}/></div></>}<Feedback error={error} success={success}/></section></div>; }

import { useState, useEffect, useRef, useCallback } from 'react';
import { collection, getDocs, query, limit, startAfter } from 'firebase/firestore';
import { db } from '../firebase';
// constraints precisa ser memoizado pelo chamador.
export default function usePaged(name, constraints, size = 20) {
    const [state, setState] = useState({ items: [], page: 0, hasNext: false, loading: true, error: '' });
    const cursors = useRef([null]), last = useRef(null), version = useRef(0);
    const load = useCallback(async (page = 0) => { const id = ++version.current; setState(s => ({ ...s, loading: true, error: '' })); try {
        const cursor = cursors.current[page];
        const q = query(collection(db, name), ...constraints, ...(cursor ? [startAfter(cursor)] : []), limit(size + 1));
        const snap = await getDocs(q);
        if (id !== version.current)
            return;
        const docs = snap.docs.slice(0, size);
        last.current = docs.at(-1) || null;
        setState({ items: docs.map(d => ({ id: d.id, ...d.data() })), page, hasNext: snap.size > size, loading: false, error: '' });
    }
    catch (e) {
        if (id === version.current)
            setState(s => ({ ...s, loading: false, error: 'Não foi possível carregar os registros: ' + (e.code || e.message) }));
    } }, [name, constraints, size]);
    const refresh = useCallback(() => { cursors.current = [null]; last.current = null; return load(0); }, [load]);
    useEffect(() => { setState({ items: [], page: 0, hasNext: false, loading: true, error: '' }); refresh(); return () => { version.current++; }; }, [refresh]);
    return { ...state, refresh, next: () => { if (state.loading || !state.hasNext || !last.current)
            return; cursors.current[state.page + 1] = last.current; load(state.page + 1); }, prev: () => { if (!state.loading && state.page > 0)
            load(state.page - 1); } };
}

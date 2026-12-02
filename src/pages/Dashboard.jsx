
import { ModuleIcon } from '../components/BrandIcon';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';

import {
    collection,
    getDocs,
    query,
    orderBy,
    limit,
    getDocsFromServer
} from 'firebase/firestore';

import { db } from '../firebase';

import {
    Users,
    ClipboardPlus,
    CalendarDays,
    Bell,
    ShieldCheck,
    UserRoundCheck,
    Baby,
    HeartPulse,
    Activity,
    RefreshCw
} from 'lucide-react';

import { useMetrics } from '../hooks/metrics';
import usePullRefresh from '../hooks/usePullRefresh';

import {
    Heading,
    Feedback,
    Empty,
    DemoMark,
    fmt,
    dateLabel
} from '../components/UI';

const cards = [
    ['Moradores', 'moradores', Users],
    ['Idosos', 'idosos', UserRoundCheck],
    ['Gestantes', 'gestantes', Baby],
    ['Hipertensos', 'hipertensos', HeartPulse],
    ['Diabéticos', 'diabeticos', Activity],
    ['Visitas pendentes', 'visitasPendentes', CalendarDays],
    ['Atendimentos', 'atendimentos', ClipboardPlus],
    ['Alertas', 'alertas', Bell]
];

export default function Dashboard({ user, perfil }) {
    const m = useMetrics();

    const [recent, setRecent] = useState([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(true);

    const seq = useRef(0);

    const loadRecent = useCallback(async (force = false) => {
        const id = ++seq.current;

        setBusy(true);
        setError('');

        try {
            const q = query(
                collection(db, 'atendimentos'),
                orderBy('criadoEm', 'desc'),
                limit(5)
            );

            const s = await (
                force ? getDocsFromServer(q) : getDocs(q)
            );

            if (id === seq.current) {
                setRecent(
                    s.docs.map(d => ({
                        id: d.id,
                        ...d.data()
                    }))
                );
            }
        } catch {
            if (id === seq.current) {
                setError(
                    'Não foi possível carregar os últimos atendimentos.'
                );
            }
        } finally {
            if (id === seq.current) {
                setBusy(false);
            }
        }
    }, []);

    useEffect(() => {
        loadRecent();

        return () => {
            seq.current++;
        };
    }, [loadRecent]);

    const pull = usePullRefresh(
        () => Promise.all([
            m.reload(),
            loadRecent(true)
        ]),
        m.loading || busy
    );

    return (
        <div className="page">

            <Heading
                title="Visão geral"
                description="Acompanhe os principais indicadores da comunidade."
            />

            {/* Indicador visível somente durante a atualização */}
            {(pull.distance > 10 || pull.refreshing) && (
                <div
                    className="pull-refresh"
                    role="status"
                    aria-label="Atualização do painel"
                >
                    <RefreshCw
                        size={22}
                        className={
                            pull.refreshing
                                ? 'refresh-spinning'
                                : ''
                        }
                        style={{
                            transform: pull.refreshing
                                ? undefined
                                : `rotate(${pull.distance * 3}deg)`
                        }}
                    />
                </div>
            )}

            <section className="hero">

                <div>
                    <span className="tag">
                        Painel principal
                    </span>

                    <h1>
                        Olá, {
                            perfil?.nome ||
                            user?.displayName ||
                            'profissional'
                        }.
                    </h1>

                    <p>
                        Gerencie a saúde da comunidade com
                        informações organizadas e acesso
                        rápido às atividades do dia.
                    </p>
                </div>

                <div className="hero-card">
                    <ShieldCheck size={30} />

                    <strong>
                        {perfil?.perfil === 'admin'
                            ? 'Administrador'
                            : 'Agente de saúde'}
                    </strong>

                    <small>
                        Área de trabalho com acesso por perfil.
                    </small>
                </div>

            </section>

            <Feedback error={m.error} />

            {m.loading && !pull.refreshing && (
                <p className="muted" role="status">
                    Calculando indicadores...
                </p>
            )}

            <section className="stats-grid">

                {cards.map(([label, key, Icon]) => (
                    <div className="stat-card" key={key}>

                        <Icon size={22} />

                        <span>{label}</span>

                        <strong>
                            {m.data ? fmt(m.data[key]) : '—'}
                        </strong>

                    </div>
                ))}

            </section>

            <section className="content-card">

                <h2>Acesso rápido</h2>

                <div className="quick-grid">

                    <Link
                        className="quick-link"
                        to="/moradores"
                    >
                        <ModuleIcon path="/moradores" />
                        Moradores
                    </Link>

                    <Link
                        className="quick-link"
                        to="/atendimentos"
                    >
                        <ModuleIcon path="/atendimentos" />
                        Atendimento
                    </Link>

                    <Link
                        className="quick-link"
                        to="/visitas"
                    >
                        <ModuleIcon path="/visitas" />
                        Agendar visita
                    </Link>

                </div>

            </section>

            <section className="content-card">

                <h2>Atendimentos recentes</h2>

                <Feedback error={error} />

                {busy ? (
                    <p className="muted">
                        Carregando...
                    </p>
                ) : !recent.length ? (
                    <Empty>
                        Nenhum atendimento.
                    </Empty>
                ) : (
                    <div className="list">

                        {recent.map(a => (
                            <article
                                className="list-item"
                                key={a.id}
                            >
                                <strong>
                                    {a.moradorNome}
                                </strong>

                                <span>
                                    {a.tipo} • {dateLabel(a.data)}
                                </span>

                                <small>
                                    {a.observacoes}
                                </small>

                                <DemoMark record={a} />

                            </article>
                        ))}

                    </div>
                )}

            </section>

        </div>
    );
}

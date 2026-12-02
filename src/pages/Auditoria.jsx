
import React, { useMemo } from 'react';
import { orderBy } from 'firebase/firestore';

import {
    Bell,
    ClipboardPlus,
    CalendarDays,
    Users,
    ShieldCheck,
    Database,
    ClipboardList
} from 'lucide-react';

import usePaged from '../hooks/usePaged';

import {
    Heading,
    Empty,
    Pager,
    dateLabel
} from '../components/UI';

// Nomes amigáveis para as operações
const ACOES = {
    PUBLICOU_ALERTA: 'Publicação de alerta',
    REGISTROU_ATENDIMENTO: 'Registro de atendimento',
    CADASTROU_MORADOR: 'Cadastro de morador',
    REMOVEU_MORADOR: 'Remoção de morador',
    EDITOU_MORADOR: 'Edição de morador',
    AGENDOU_VISITA: 'Agendamento de visita',
    ALTEROU_STATUS_VISITA: 'Alteração de status da visita',
    EDITOU_VISITA: 'Edição de visita',
    REGISTROU_TRIAGEM_VISITA: 'Registro de triagem',
    EDITOU_TRIAGEM_VISITA: 'Edição de triagem',
    APROVOU_USUARIO: 'Aprovação de usuário',
    BLOQUEOU_USUARIO: 'Bloqueio de usuário',
    DESBLOQUEOU_USUARIO: 'Desbloqueio de usuário',
    ALTEROU_PERFIL_AGENTE: 'Alteração de perfil para agente',
    ALTEROU_PERFIL_ADMIN: 'Alteração de perfil para administrador',
    ENVIOU_RESET_SENHA: 'Redefinição de senha',
    GEROU_BACKUP: 'Geração de backup'
};

// Categorias e ícones
const ENTIDADES = {
    moradores: {
        nome: 'Moradores',
        icon: Users
    },
    atendimentos: {
        nome: 'Atendimentos',
        icon: ClipboardPlus
    },
    visitas: {
        nome: 'Visitas domiciliares',
        icon: CalendarDays
    },
    alertas: {
        nome: 'Alertas',
        icon: Bell
    },
    users: {
        nome: 'Gerenciamento de usuários',
        icon: ShieldCheck
    },
    backup: {
        nome: 'Backup do sistema',
        icon: Database
    }
};

// Tradução dos campos de auditoria
const CAMPOS = {
    nome: 'Nome',
    moradorNome: 'Morador',
    moradorId: 'Identificador do morador',
    titulo: 'Título do alerta',
    motivo: 'Motivo da visita',
    tipo: 'Tipo de atendimento',
    status: 'Status',
    perfil: 'Perfil de acesso',
    ativo: 'Usuário ativo',
    aprovado: 'Usuário aprovado',
    email: 'E-mail',
    documento: 'CPF/CNS',
    cpfOuCns: 'CPF/CNS',
    observacoes: 'Observações',
    encaminhamento: 'Encaminhamento',
    sinaisVitais: 'Sinais vitais',
    prioridade: 'Prioridade',
    categoria: 'Categoria',
    dataHora: 'Data e hora',
    data: 'Data',
    colecoes: 'Módulos incluídos',
    camposAlterados: 'Campos alterados',
    visitaId: 'Identificador da visita',
    unidade: 'Unidade de saúde'
};

// Tradução dos valores
const VALORES = {
    pendente: 'Pendente',
    realizada: 'Realizada',
    cancelada: 'Cancelada',
    concluida: 'Concluída',
    admin: 'Administrador',
    agente: 'Agente de saúde',
    baixo: 'Baixo',
    medio: 'Médio',
    alto: 'Alto',
    normal: 'Normal',
    alta: 'Alta',
    urgente: 'Urgente',
    moradores: 'Moradores',
    atendimentos: 'Atendimentos',
    visitas: 'Visitas domiciliares',
    alertas: 'Alertas',
    users: 'Usuários',
    auditoria: 'Auditoria'
};

function humanizar(texto) {
    const valor = String(texto || '')
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase();

    return valor.charAt(0).toUpperCase() + valor.slice(1);
}

function nomeAcao(acao) {
    return ACOES[acao] || humanizar(acao || 'Operação');
}

function nomeCampo(campo) {
    return CAMPOS[campo] || humanizar(campo);
}

function formatarValor(valor) {
    if (valor === true) return 'Sim';
    if (valor === false) return 'Não';

    if (
        valor === null ||
        valor === undefined ||
        valor === ''
    ) {
        return 'Não informado';
    }

    if (Array.isArray(valor)) {
        return valor.map(formatarValor).join(', ');
    }

    if (typeof valor?.toDate === 'function') {
        return dateLabel(valor);
    }

    if (typeof valor === 'object') {
        return Object.entries(valor)
            .map(([campo, dado]) =>
                `${nomeCampo(campo)}: ${formatarValor(dado)}`
            )
            .join(' | ');
    }

    if (typeof valor === 'string') {
        return VALORES[valor] || CAMPOS[valor] || valor;
    }

    return String(valor);
}

function RegistroAuditoria({ registro }) {

    const detalhes =
        registro.detalhes &&
        typeof registro.detalhes === 'object'
            ? registro.detalhes
            : {};

    const entidade = ENTIDADES[registro.entidade] || {
        nome: humanizar(registro.entidade || 'Sistema'),
        icon: ClipboardList
    };

    const Icon = entidade.icon;

    // Separa identificadores internos dos dados principais
    const camposTecnicos = Object.entries(detalhes).filter(
        ([campo]) => /id$/i.test(campo)
    );

    const camposVisiveis = Object.entries(detalhes).filter(
        ([campo]) => !/id$/i.test(campo)
    );

    return (
        <article
            className="list-item"
            style={{
                padding: '18px',
                gap: '10px'
            }}
        >

            {/* Título e ícone da operação */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                }}
            >

                <div
                    style={{
                        width: '42px',
                        height: '42px',
                        flexShrink: 0,
                        borderRadius: '10px',
                        background: '#e0f3ee',
                        color: '#008577',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    <Icon size={22} />
                </div>

                <div>
                    <strong style={{ fontSize: '15px' }}>
                        {nomeAcao(registro.acao)}
                    </strong>

                    <small
                        className="muted"
                        style={{ display: 'block' }}
                    >
                        {dateLabel(registro.criadoEm)}
                    </small>
                </div>

            </div>

            {/* Responsável pela operação */}
            <div>
                <small className="muted">
                    Responsável
                </small>

                <div>
                    <strong>
                        {registro.usuarioNome || 'Usuário'}
                    </strong>
                </div>

                {registro.usuarioEmail && (
                    <small className="muted">
                        {registro.usuarioEmail}
                    </small>
                )}
            </div>

            {/* Categoria do registro */}
            <div>
                <small className="muted">
                    Categoria
                </small>

                <div>
                    {entidade.nome}
                </div>
            </div>

            {/* Morador relacionado */}
            {(detalhes.moradorNome ||
                (registro.entidade === 'moradores' &&
                    detalhes.nome)) && (
                <div>
                    <small className="muted">
                        Morador
                    </small>

                    <div>
                        {detalhes.moradorNome || detalhes.nome}
                    </div>
                </div>
            )}

            {/* Alerta relacionado */}
            {detalhes.titulo && (
                <div>
                    <small className="muted">
                        Título do alerta
                    </small>

                    <div>
                        {detalhes.titulo}
                    </div>
                </div>
            )}

            {/* Motivo da visita */}
            {detalhes.motivo && (
                <div>
                    <small className="muted">
                        Motivo
                    </small>

                    <div>
                        {detalhes.motivo}
                    </div>
                </div>
            )}

            {/* Tipo de atendimento */}
            {detalhes.tipo && (
                <div>
                    <small className="muted">
                        Tipo de atendimento
                    </small>

                    <div>
                        {formatarValor(detalhes.tipo)}
                    </div>
                </div>
            )}

            {/* Status da operação */}
            {detalhes.status && (
                <div>
                    <small className="muted">
                        Status
                    </small>

                    <div style={{ marginTop: '4px' }}>
                        <span
                            className={`status ${detalhes.status}`}
                        >
                            {formatarValor(detalhes.status)}
                        </span>
                    </div>
                </div>
            )}

            {/* Detalhes organizados */}
            <details
                style={{
                    borderTop: '1px solid #dce5e9',
                    paddingTop: '12px',
                    marginTop: '5px'
                }}
            >

                <summary
                    style={{
                        cursor: 'pointer',
                        fontWeight: 500
                    }}
                >
                    Detalhes da operação
                </summary>

                <div
                    className="history-box"
                    style={{ marginTop: '12px' }}
                >

                    {camposVisiveis.length === 0 ? (
                        <small className="muted">
                            Nenhuma informação adicional registrada.
                        </small>
                    ) : (
                        camposVisiveis.map(([campo, valor]) => (
                            <div
                                key={campo}
                                style={{
                                    marginBottom: '10px',
                                    overflowWrap: 'anywhere'
                                }}
                            >
                                <small className="muted">
                                    {nomeCampo(campo)}
                                </small>

                                <div>
                                    {formatarValor(valor)}
                                </div>
                            </div>
                        ))
                    )}

                    {/* Identificadores ficam recolhidos */}
                    <details
                        style={{
                            marginTop: '10px',
                            fontSize: '12px'
                        }}
                    >

                        <summary
                            style={{ cursor: 'pointer' }}
                        >
                            Informações técnicas
                        </summary>

                        <div
                            style={{
                                marginTop: '10px',
                                overflowWrap: 'anywhere'
                            }}
                        >
                            <p>
                                <strong>ID da auditoria:</strong>
                                {' '}{registro.id}
                            </p>

                            <p>
                                <strong>ID do registro:</strong>
                                {' '}
                                {registro.entidadeId ||
                                    'Não informado'}
                            </p>

                            <p>
                                <strong>Código da operação:</strong>
                                {' '}{registro.acao}
                            </p>

                            <p>
                                <strong>Coleção:</strong>
                                {' '}{registro.entidade}
                            </p>

                            {camposTecnicos.map(([campo, valor]) => (
                                <p key={campo}>
                                    <strong>
                                        {nomeCampo(campo)}:
                                    </strong>
                                    {' '}{formatarValor(valor)}
                                </p>
                            ))}
                        </div>

                    </details>

                </div>

            </details>

        </article>
    );
}

export default function Auditoria() {

    const constraints = useMemo(
        () => [orderBy('criadoEm', 'desc')],
        []
    );

    const data = usePaged(
        'auditoria',
        constraints,
        25
    );

    return (
        <div className="page">

            <Heading
                title="Auditoria"
                description="Consulte o histórico de operações registradas no sistema."
            />

            <section className="content-card">

                <h2>Atividades registradas</h2>

                {!data.loading &&
                    !data.items.length &&
                    !data.error && (
                        <Empty>
                            Nenhum registro de auditoria.
                        </Empty>
                    )}

                <div className="list">

                    {data.items.map(registro => (
                        <RegistroAuditoria
                            key={registro.id}
                            registro={registro}
                        />
                    ))}

                </div>

                <Pager data={data} />

            </section>

        </div>
    );
}

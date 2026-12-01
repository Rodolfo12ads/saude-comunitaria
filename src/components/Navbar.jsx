import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { LogOut, Menu, X } from 'lucide-react';
import { auth } from '../firebase';
import { BrandIcon, ModuleIcon } from './BrandIcon';

const core = [
    ['/', 'Início'],
    ['/moradores', 'Moradores'],
    ['/atendimentos', 'Atendimentos'],
    ['/visitas', 'Visitas'],
    ['/alertas', 'Alertas'],
    ['/relatorios', 'Relatórios'],
];

const admin = [
    ['/admin', 'Administração'],
    ['/auditoria', 'Auditoria'],
    ['/backup', 'Backup'],
];

export default function Navbar({ perfil }) {
    const [open, setOpen] = useState(false);
    const [hideHeader, setHideHeader] = useState(false);
    const nav = useNavigate();
    const { pathname } = useLocation();
    const isAdmin = perfil?.perfil === 'admin';

    useEffect(() => {
        setOpen(false);
        setHideHeader(false);
    }, [pathname]);

    useEffect(() => {
        const close = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, []);

    useEffect(() => {
        const mobile = window.matchMedia('(max-width: 760px)');
        const scrollPosition = () => {
            const root = document.scrollingElement || document.documentElement;
            const max = Math.max(0, root.scrollHeight - root.clientHeight);
            return Math.min(max, Math.max(0, window.scrollY));
        };
        let lastScroll = scrollPosition();
        let movement = 0;
        setHideHeader(false);

        const handleScroll = () => {
            const current = scrollPosition();
            if (!mobile.matches || open || current <= 20) {
                setHideHeader(false);
                movement = 0;
                lastScroll = current;
                return;
            }

            const delta = current - lastScroll;
            lastScroll = current;
            if (delta === 0) return;
            if (Math.sign(delta) !== Math.sign(movement)) movement = 0;
            movement += delta;

            if (movement >= 10) {
                setHideHeader(true);
                movement = 0;
            } else if (movement <= -10) {
                setHideHeader(false);
                movement = 0;
            }
        };

        const handleResize = () => {
            lastScroll = scrollPosition();
            movement = 0;
            setHideHeader(false);
            if (!mobile.matches) setOpen(false);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        mobile.addEventListener('change', handleResize);
        return () => {
            window.removeEventListener('scroll', handleScroll);
            mobile.removeEventListener('change', handleResize);
        };
    }, [open, pathname]);

    async function sair() {
        try {
            await signOut(auth);
            nav('/login', { replace: true });
        } catch {
            alert('Não foi possível sair. Tente novamente.');
        }
    }

    const item = ([to, label]) => (
        <NavLink end={to === '/'} to={to} key={to} onClick={() => setOpen(false)}>
            <ModuleIcon path={to} />
            <span>{label}</span>
        </NavLink>
    );

    return (
        <>
            <header className={`topbar${open ? ' open' : ''}${hideHeader && !open ? ' header-hidden' : ''}`}>
                <Link to="/" className="brand" onClick={() => setOpen(false)}>
                    <span className="brand-icon"><BrandIcon /></span>
                    <div>
                        <strong>Saúde Comunitária</strong>
                        <small>{isAdmin ? 'Administrador' : 'Agente de saúde'}</small>
                    </div>
                </Link>

                <button
                    className="mobile-toggle"
                    type="button"
                    aria-label={open ? 'Fechar menu' : 'Abrir menu'}
                    aria-expanded={open}
                    aria-controls="app-navigation"
                    onClick={() => setOpen(v => !v)}
                >
                    {open ? <X /> : <Menu />}
                </button>

                {open && (
                    <button
                        type="button"
                        className="nav-overlay"
                        aria-label="Fechar menu"
                        onClick={() => setOpen(false)}
                    />
                )}

                <nav id="app-navigation" className="nav-links" aria-label="Menu principal">
                    <span className="nav-label">Área de trabalho</span>
                    {core.map(item)}
                    {isAdmin && (
                        <>
                            <span className="nav-label">Gestão</span>
                            {admin.map(item)}
                        </>
                    )}
                    <button type="button" className="logout-btn nav-logout" style={{ display: 'none' }} onClick={sair}>
                        <LogOut size={18} /> Sair
                    </button>
                </nav>

                <div className="sidebar-footer">
                    <small className="caption">Gestão em saúde</small>
                    <button type="button" className="logout-btn" onClick={sair}>
                        <LogOut size={18} /> Sair
                    </button>
                </div>
            </header>

            {!open && (
                <nav className="mobile-bottom" aria-label="Acesso rápido">
                    {core.slice(0, 4).map(item)}
                </nav>
            )}
        </>
    );
}

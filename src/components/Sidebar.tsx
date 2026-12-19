import { ArrowUpRight, CalendarDays, FileText, Home, Instagram, Mail, Phone, Sprout, TrendingUp, Users, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageToggle } from './LanguageToggle';
import { BrandMark } from './Navbar';

type SidebarProps = {
  open: boolean;
  onClose: () => void;
  onRequestQuote: () => void;
};

export function Sidebar({ open, onClose, onRequestQuote }: SidebarProps) {
  const { t } = useLanguage();
  if (!open) return null;

  const links = [
    { label: t.sidebar.home, href: '#inicio', icon: Home },
    { label: t.sidebar.about, href: '#sobre', icon: Sprout },
    { label: t.sidebar.magazines, href: '#revistas', icon: FileText },
    { label: t.sidebar.services, href: '#servicos', icon: Users },
    { label: t.sidebar.impact, href: '#portfolio', icon: TrendingUp },
    { label: t.sidebar.subscription, href: '#subscricao', icon: CalendarDays },
    { label: t.sidebar.contacts, href: '#contactos', icon: Mail },
  ];

  const handleLinkClick = () => onClose();

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t.sidebar.menu}>
      <button
        className="absolute inset-0 h-full w-full bg-agriDark/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label={t.sidebar.close}
      />

      <aside className="animate-slide-in-left relative flex h-full w-[85%] max-w-[320px] flex-col overflow-y-auto bg-agriDark px-5 pb-6 pt-5 text-white shadow-2xl">
        {/* Topo: logo + fechar */}
        <div className="flex h-12 items-center justify-between">
          <div onClick={handleLinkClick}>
            <BrandMark light className="h-24" />
          </div>
          <button
            onClick={onClose}
            className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label={t.sidebar.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-5 h-px bg-white/10" />

        {/* Título da secção + idioma */}
        {/* <div className="mb-3 flex items-center justify-between px-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">{t.sidebar.explore}</p>
          <LanguageToggle compact />
        </div> */}

        {/* Links */}
        <nav className="space-y-1" aria-label={t.sidebar.menu}>
          {links.map(({ label, href, icon: Icon }) => (
            <a
              key={href}
              href={href}
              onClick={handleLinkClick}
              className="group flex h-12 items-center gap-3 rounded-xl px-2 text-[15px] font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 transition group-hover:bg-agriGreen/20">
                <Icon className="h-[18px] w-[18px] text-agriGreen" />
              </span>
              {label}
            </a>
          ))}
        </nav>

        {/* Rodapé */}
        <div className="mt-auto pt-8">
          <button
            onClick={() => {
              onClose();
              onRequestQuote();
            }}
            className="focus-ring flex h-12 w-full items-center justify-between rounded-full bg-agriGreen px-5 text-sm font-bold text-white shadow-lg shadow-agriGreen/20 transition hover:bg-[#08aa50]"
          >
            {t.nav.quote} <ArrowUpRight className="h-4 w-4" />
          </button>

          <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[13px] text-white/60">
            <p className="font-semibold text-white/80">{t.sidebar.talk}</p>
            <a href="tel:+258841498204" className="flex items-center gap-2.5 transition hover:text-white">
              <Phone className="h-4 w-4 shrink-0 text-agriGreen" /> +258 84 149 8204
            </a>
            <a href="mailto:agrimagmz@gmail.com" className="flex items-center gap-2.5 transition hover:text-white">
              <Mail className="h-4 w-4 shrink-0 text-agriGreen" /> agrimagmz@gmail.com
            </a>
            <a
              href="https://instagram.com/revista_agrimag"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 transition hover:text-white"
            >
              <Instagram className="h-4 w-4 shrink-0 text-agriGreen" /> @AgriMagMoz
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
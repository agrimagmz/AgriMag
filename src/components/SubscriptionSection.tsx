import { FormEvent, useState } from 'react';
import { ArrowUpRight, Check, LoaderCircle, Mail, Send } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { magazines } from '../data/magazines';
import { usePublishedMagazines } from '../firebase/usePublications';
import { createSubscriber, recordAnalyticsEvent, sendLatestEditionEmail } from '../firebase/publicLeads';

export function SubscriptionSection() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'error' | 'success' | 'submitting'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const { language, t } = useLanguage();
  const { items } = usePublishedMagazines(magazines);
  const latest = items[0];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
    if (!isValid || !consent) {
      setErrorMessage(!isValid ? t.subscription.error : (language === 'en' ? 'Please accept the communication consent.' : 'Aceite o consentimento de comunicação para continuar.'));
      setStatus('error');
      return;
    }
    if (!latest?.pdfUrl) {
      setErrorMessage(language === 'en' ? 'The latest edition is not ready for email delivery yet.' : 'A edição mais recente ainda não está pronta para envio por email.');
      setStatus('error');
      return;
    }
    setStatus('submitting');
    setErrorMessage('');
    try {
      await createSubscriber({ email: normalizedEmail, language, consent: true });
      await sendLatestEditionEmail(normalizedEmail, language, latest.pdfUrl, latest.edition);
      void recordAnalyticsEvent({ eventType: 'subscription', language, metadata: { edition: latest.edition } }).catch(() => undefined);
      setStatus('success');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : (language === 'en' ? 'Subscription failed. Please try again.' : 'Não foi possível concluir a subscrição. Tente novamente.'));
      setStatus('error');
    }
  };

  return (
    <section id="subscricao" className="bg-[#F8FAFC] py-24 sm:py-32">
      <div className="container-shell">
        <div className="relative overflow-hidden rounded-[30px] bg-agriGreen px-6 py-12 text-white shadow-soft sm:px-12 lg:px-16 lg:py-16">
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -bottom-40 right-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute inset-0 noise-overlay opacity-70" />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-end">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-white/70"><Mail className="h-3.5 w-3.5" /> {t.subscription.eyebrow}</span>
              <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.06em] sm:text-5xl">{t.subscription.title}</h2>
              <p className="mt-5 max-w-md text-sm leading-6 text-white/75">{t.subscription.description}</p>
            </div>
            <div>
              <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row" noValidate>
                <label className="sr-only" htmlFor="newsletter-email">{t.subscription.emailLabel}</label>
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-agriDark/45" />
                  <input id="newsletter-email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setStatus('idle'); }} placeholder={t.subscription.placeholder} className="focus-ring h-14 w-full rounded-2xl border-0 bg-white pl-11 pr-4 text-sm text-agriDark outline-none placeholder:text-slate-400" aria-invalid={status === 'error'} disabled={status === 'submitting'} />
                </div>
                <button type="submit" disabled={status === 'submitting'} className="focus-ring inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-agriDark px-5 text-sm font-bold text-white transition hover:bg-[#022f35] disabled:cursor-wait disabled:opacity-70">
                  {status === 'submitting' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {status === 'submitting' ? (language === 'en' ? 'Sending...' : 'A enviar...') : t.subscription.subscribe}
                </button>
              </form>
              <label className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-white/75">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={status === 'submitting'} className="mt-1 h-3.5 w-3.5 accent-[#03454D]" />
                <span>{language === 'en' ? 'I agree to receive AgriMag editions and relevant communications.' : 'Aceito receber edições da AgriMag e comunicações relevantes.'}</span>
              </label>
              <div className="mt-4 min-h-5 text-xs font-semibold" aria-live="polite">
                {status === 'error' && <span className="text-white">{errorMessage}</span>}
                {status === 'success' && <span className="inline-flex items-center gap-2 text-white"><Check className="h-4 w-4" /> {t.subscription.success}</span>}
                {status === 'idle' && <span className="text-white/55">{t.subscription.idle}</span>}
              </div>
              <a href="#contactos" className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-white/75 transition hover:text-white">{t.subscription.talk} <ArrowUpRight className="h-3.5 w-3.5" /></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

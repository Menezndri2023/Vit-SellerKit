'use client';

import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { addTask, completeTask, deleteProspect, deleteTask, emailUser, importProspects, moveProspect, noteProspect, resendVerification, saveProspect, type AdminState } from '@/app/[locale]/admin/crm-actions';
import { keepValues } from '@/components/form/fields';
import { CHANNELS, CHANNEL_LABEL, KIND_LABEL, PROSPECT_KINDS, PROSPECT_STAGES, PROSPECT_TARGETS, STAGE_LABEL, TARGET_LABEL } from '@/lib/admin/prospects';
import { control, primaryBtn, secondaryBtn } from './ui';

function Result({ state }: { state: AdminState }) {
  return (
    <p role="status" className={`text-sm font-medium ${state.error ? 'text-loss' : 'text-profit'}`}>
      {state.error ?? state.ok ?? ''}
    </p>
  );
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm font-medium ${wide ? 'sm:col-span-2' : ''}`}>
      {label}
      {children}
    </label>
  );
}

/** Message to one user: prepared for their situation, read and sent by hand. */
export function EmailUserForm({ userId, subject, body }: { userId: string; subject: string; body: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(emailUser.bind(null, userId), {});
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-3">
      <Field label="Objet">
        <input name="subject" required maxLength={150} defaultValue={subject} className={control} />
      </Field>
      <Field label="Message">
        <textarea name="body" required rows={9} maxLength={5000} defaultValue={body} dir="auto" className={`${control} h-auto py-3 leading-relaxed`} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={primaryBtn}>
          {pending ? 'Envoi…' : 'Envoyer le message'}
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

export function ResendVerification({ userId }: { userId: string }) {
  const [state, setState] = useState<AdminState>({});
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={pending} className={primaryBtn} onClick={() => start(async () => setState(await resendVerification(userId)))}>
        {pending ? 'Envoi…' : 'Renvoyer l’e-mail de confirmation'}
      </button>
      <Result state={state} />
    </div>
  );
}

/** Note or dated reminder. The field empties once saved. */
export function TaskForm({ userId, placeholder }: { userId?: string; placeholder: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(addTask.bind(null, userId ?? null), {});
  return (
    <form action={action} className={`flex flex-col gap-2 sm:flex-row ${userId ? 'sm:flex-wrap' : ''}`}>
      <input name="text" required maxLength={1000} placeholder={placeholder} aria-label={placeholder} className={`${control} ${userId ? '' : 'sm:flex-1'}`} />
      <input name="dueAt" type="date" aria-label="Me le rappeler le (facultatif)" title="Me le rappeler le (facultatif)" className={`${control} sm:w-44`} />
      <button type="submit" disabled={pending} className={secondaryBtn}>
        Ajouter
      </button>
      {state.error && <Result state={state} />}
    </form>
  );
}

export function TaskButtons({ id, isTask }: { id: string; isTask: boolean }) {
  const [pending, start] = useTransition();
  return (
    <span className="flex shrink-0 gap-3 text-sm font-semibold">
      {isTask && (
        <button type="button" disabled={pending} onClick={() => start(() => completeTask(id))} className="text-primary-ink hover:underline disabled:opacity-50">
          Fait
        </button>
      )}
      <button type="button" disabled={pending} onClick={() => start(() => deleteTask(id))} className="text-muted hover:text-loss disabled:opacity-50">
        Supprimer
      </button>
    </span>
  );
}

export type ProspectValues = { id?: string; name?: string; kind?: string; target?: string; channel?: string; contact?: string; url?: string; country?: string; city?: string; message?: string; nextAt?: string };

export function ProspectForm({ initial }: { initial: ProspectValues }) {
  const locale = useLocale();
  const [state, action, pending] = useActionState<AdminState, FormData>(saveProspect.bind(null, initial.id ?? null), {});
  const options = <T extends string>(keys: readonly T[], labels: Record<T, string>) =>
    keys.map((k) => (
      <option key={k} value={k}>
        {labels[k]}
      </option>
    ));
  return (
    <form onSubmit={keepValues(action)} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <Field label="Nom" wide>
        <input name="name" required maxLength={150} defaultValue={initial.name} className={control} />
      </Field>
      <Field label="Type">
        <select name="kind" defaultValue={initial.kind ?? 'seller'} className={control}>
          {options(PROSPECT_KINDS, KIND_LABEL)}
        </select>
      </Field>
      <Field label="À lui proposer">
        <select name="target" defaultValue={initial.target ?? 'packs'} className={control}>
          {options(PROSPECT_TARGETS, TARGET_LABEL)}
        </select>
      </Field>
      <Field label="Canal">
        <select name="channel" defaultValue={initial.channel ?? 'whatsapp'} className={control}>
          {options(CHANNELS, CHANNEL_LABEL)}
        </select>
      </Field>
      <Field label="Numéro, compte ou e-mail">
        <input name="contact" maxLength={254} defaultValue={initial.contact} className={control} />
      </Field>
      <Field label="Site ou page" wide>
        <input name="url" type="url" maxLength={500} placeholder="https://" defaultValue={initial.url} className={control} />
      </Field>
      <Field label="Ville">
        <input name="city" maxLength={100} defaultValue={initial.city} className={control} />
      </Field>
      <Field label="Pays (2 lettres)">
        <input name="country" maxLength={2} placeholder="MA" defaultValue={initial.country} className={`${control} uppercase`} />
      </Field>
      <Field label="Message prêt à envoyer" wide>
        <textarea name="message" rows={6} maxLength={3000} dir="auto" defaultValue={initial.message} className={`${control} h-auto py-3 leading-relaxed`} />
      </Field>
      <Field label="Prochaine relance">
        <input name="nextAt" type="date" defaultValue={initial.nextAt} className={control} />
      </Field>
      <div className="flex items-center justify-end gap-4 self-end">
        <Result state={state} />
        <button type="submit" disabled={pending} className={primaryBtn}>
          {pending ? '…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  );
}

/** Opens WhatsApp, Instagram, the mail app… with the message. The admin sends it, then says so here. */
export function ProspectActions({ id, stage, link, message, channel }: { id: string; stage: string; link: string | null; message?: string; channel: string }) {
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className={`${primaryBtn} inline-grid place-items-center`}>
            Ouvrir {channel}
          </a>
        )}
        {message && (
          <button type="button" className={secondaryBtn} onClick={async () => (await navigator.clipboard.writeText(message), setCopied(true), setTimeout(() => setCopied(false), 2000))}>
            {copied ? 'Copié !' : 'Copier le message'}
          </button>
        )}
        {stage === 'new' && (
          <button type="button" disabled={pending} className={secondaryBtn} onClick={() => start(() => moveProspect(id, 'contacted'))}>
            J’ai envoyé le message
          </button>
        )}
      </div>
      <div role="group" aria-label="Étape" className="flex flex-wrap gap-2">
        {PROSPECT_STAGES.map((s) => (
          <button key={s} type="button" disabled={pending || s === stage} aria-pressed={s === stage} onClick={() => start(() => moveProspect(id, s))} className={`rounded-full border px-3.5 py-2 text-sm font-medium ${s === stage ? 'border-ink bg-ink text-bg' : 'border-line text-muted hover:text-ink disabled:opacity-60'}`}>
            {STAGE_LABEL[s]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProspectNote({ id }: { id: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(noteProspect.bind(null, id), {});
  return (
    <form action={action} className="flex gap-2">
      <input name="text" required maxLength={1000} placeholder="Ce qu’il a répondu, ce qu’il faut retenir…" aria-label="Nouvelle note" className={control} />
      <button type="submit" disabled={pending} className={secondaryBtn}>
        Ajouter
      </button>
      {state.error && <Result state={state} />}
    </form>
  );
}

export function DeleteProspect({ id }: { id: string }) {
  const locale = useLocale();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => confirm('Supprimer ce prospect et ses notes ?') && start(() => deleteProspect(id, locale))} className="self-start text-sm font-medium text-muted hover:text-loss">
      Supprimer ce prospect
    </button>
  );
}

export function ImportProspects() {
  const [state, action, pending] = useActionState<AdminState, FormData>(importProspects, {});
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (state.ok && area.current) area.current.value = '';
  }, [state]);
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-3">
      <p className="text-sm text-muted">Copie un tableau depuis Google Sheets ou un fichier CSV, avec les titres sur la première ligne : nom (obligatoire), contact, canal, url, ville, pays, type, cible, message.</p>
      <textarea ref={area} name="table" required rows={6} aria-label="Tableau de prospects" className={`${control} h-auto py-3 font-mono text-sm`} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={secondaryBtn}>
          {pending ? '…' : 'Importer'}
        </button>
        <Result state={state} />
      </div>
    </form>
  );
}

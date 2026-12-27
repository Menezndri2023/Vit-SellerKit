'use client';

import { useActionState, useState, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { addTask, completeTask, deleteProspect, deleteTask, emailUser, importProspects, moveProspect, noteProspect, resendVerification, saveProspect, type AdminState } from '@/app/[locale]/admin/crm-actions';
import { keepValues } from '@/components/form/fields';
import { CHANNELS, CHANNEL_LABEL, IMPORT_ERROR, KIND_LABEL, PROSPECT_KINDS, PROSPECT_STAGES, PROSPECT_TARGETS, STAGE_LABEL, TARGET_LABEL, parseProspects } from '@/lib/admin/prospects';
import { control, primaryBtn, secondaryBtn } from './ui';

export function Result({ state }: { state: AdminState }) {
  return (
    <p role="status" className={`text-sm font-medium ${state.error ? 'text-loss' : 'text-profit'}`}>
      {state.error ?? state.ok ?? ''}
    </p>
  );
}

export function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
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

export function ResendVerification({ userId, again }: { userId: string; again?: boolean }) {
  const [state, setState] = useState<AdminState>({});
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={pending} className={primaryBtn} onClick={() => start(async () => setState(await resendVerification(userId)))}>
        {pending ? 'Envoi…' : again ? 'Le renvoyer encore une fois' : 'Renvoyer l’e-mail de confirmation'}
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
  // Margokit cannot see what is sent in WhatsApp or Instagram: ask right after opening or copying
  const [ask, setAsk] = useState(false);
  const sent = () => start(async () => {
    await moveProspect(id, 'contacted');
    setAsk(false);
  });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" onClick={() => setAsk(true)} className={`${primaryBtn} inline-grid place-items-center`}>
            Ouvrir {channel}
          </a>
        )}
        {message && (
          <button type="button" className={secondaryBtn} onClick={async () => (await navigator.clipboard.writeText(message), setCopied(true), setAsk(true), setTimeout(() => setCopied(false), 2000))}>
            {copied ? 'Copié !' : 'Copier le message'}
          </button>
        )}
        {stage === 'new' && !ask && (
          <button type="button" disabled={pending} className={secondaryBtn} onClick={sent}>
            J’ai envoyé le message
          </button>
        )}
      </div>
      {ask && (
        <div role="status" className="flex flex-col gap-3 rounded-xl bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-primary-ink">Tu as envoyé le message ?</p>
          <span className="flex gap-2">
            <button type="button" disabled={pending} className={primaryBtn} onClick={sent}>
              {pending ? '…' : 'Oui, envoyé'}
            </button>
            <button type="button" className={secondaryBtn} onClick={() => setAsk(false)}>
              Pas encore
            </button>
          </span>
        </div>
      )}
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

/** UTF-8, or Windows-1252 as written by Excel on Windows. */
async function readText(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Choose a file (or drop it), see what it contains, then import. Pasting a table stays possible. */
export function ImportProspects() {
  const [state, setState] = useState<AdminState>({});
  const [table, setTable] = useState('');
  const [fileName, setFileName] = useState('');
  const [pending, start] = useTransition();
  const parsed = table.trim() ? parseProspects(table) : null;

  async function choose(file: File | undefined) {
    setState({});
    setTable('');
    setFileName(file?.name ?? '');
    if (!file) return;
    if (/\.(xlsx?|ods|numbers)$/i.test(file.name)) return setState({ error: 'Ce fichier est un classeur. Dans Excel ou Google Sheets, enregistre-le ou télécharge-le au format CSV, puis choisis ce fichier CSV.' });
    if (file.size > 500_000) return setState({ error: 'Fichier trop lourd : 500 Ko maximum.' });
    const text = await readText(file);
    if (!text.trim()) return setState({ error: IMPORT_ERROR.empty });
    setTable(text);
  }

  const submit = () =>
    start(async () => {
      const data = new FormData();
      data.set('table', table);
      const result = await importProspects({}, data);
      setState(result);
      if (result.ok) {
        setTable('');
        setFileName('');
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <label className="relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-line bg-bg px-4 py-7 text-center focus-within:border-primary-ink hover:border-primary-ink">
        <span className="font-semibold">{fileName || 'Choisir un fichier CSV'}</span>
        <span className="text-sm text-muted">{fileName ? 'Clique pour en choisir un autre' : 'ou dépose-le ici'}</span>
        {/* Covers the whole area, so that dropping a file works too; emptied to allow choosing the same file again */}
        <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" aria-label="Fichier de prospects" className="absolute inset-0 size-full cursor-pointer opacity-0" onClick={(e) => (e.currentTarget.value = '')} onChange={(e) => choose(e.target.files?.[0])} />
      </label>
      <details>
        <summary className="cursor-pointer text-sm font-medium text-muted">Je préfère coller un tableau</summary>
        <textarea value={fileName ? '' : table} onChange={(e) => (setFileName(''), setState({}), setTable(e.target.value))} rows={6} aria-label="Tableau de prospects" className={`${control} mt-3 h-auto py-3 font-mono text-sm`} />
      </details>
      {parsed?.error && <Result state={{ error: IMPORT_ERROR[parsed.error] }} />}
      {parsed && !parsed.error && (
        <div className="rounded-xl border border-line p-4">
          <p className="font-semibold">
            {parsed.rows.length} prospect{parsed.rows.length > 1 ? 's' : ''} trouvé{parsed.rows.length > 1 ? 's' : ''}
            {parsed.skipped > 0 && <span className="font-normal text-muted"> · {parsed.skipped} ligne(s) sans nom ignorée(s)</span>}
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-muted">
            {parsed.rows.slice(0, 5).map((r, i) => (
              <li key={i} className="truncate">
                <strong className="text-ink">{r.name}</strong> · {[CHANNEL_LABEL[r.channel], r.contact, r.message ? 'message prêt' : 'sans message'].filter(Boolean).join(' · ')}
              </li>
            ))}
            {parsed.rows.length > 5 && <li>… et {parsed.rows.length - 5} de plus</li>}
          </ul>
          {parsed.rows.length > 0 && (
            <button type="button" disabled={pending} onClick={submit} className={`${primaryBtn} mt-4`}>
              {pending ? 'Import…' : `Importer ${parsed.rows.length} prospect${parsed.rows.length > 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      )}
      <Result state={state} />
      <p className="text-xs text-muted">Première ligne : les titres. Seul « nom » est obligatoire ; reconnus aussi : contact, canal, url, ville, pays, type, cible, message. Un prospect déjà dans ta liste n’est pas ajouté deux fois.</p>
    </div>
  );
}

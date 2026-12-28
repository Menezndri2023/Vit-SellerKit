'use client';

import { useActionState, useState, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { createCampaign, pauseCampaign, resetCampaignTexts, saveCampaign, setUserEmails, startCampaign, testCampaign } from '@/app/[locale]/admin/campaign-actions';
import type { AdminState } from '@/app/[locale]/admin/crm-actions';
import { keepValues } from '@/components/form/fields';
import { Field, Result } from './forms';
import { control, primaryBtn, secondaryBtn } from './ui';

export function NewCampaign() {
  const locale = useLocale();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => createCampaign(locale))} className={primaryBtn}>
      Préparer une campagne
    </button>
  );
}

export function UserEmailsSwitch({ on }: { on: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => setUserEmails(!on))} className={on ? secondaryBtn : primaryBtn}>
      {on ? 'Mettre en pause' : 'Réactiver'}
    </button>
  );
}

export function CampaignButtons({ id, active, people, first, ready }: { id: string; active: boolean; people: number; first: string; ready: boolean }) {
  const [state, setState] = useState<AdminState>({});
  const [pending, start] = useTransition();
  const run = (f: (id: string) => Promise<AdminState>) => start(async () => setState(await f(id)));
  return (
    <div className="flex flex-wrap items-center gap-3">
      {active ? (
        <button type="button" disabled={pending} onClick={() => run(pauseCampaign)} className={secondaryBtn}>
          Mettre en pause
        </button>
      ) : (
        <button type="button" disabled={pending || !ready || !people} onClick={() => confirm(`Lancer la campagne ? ${people} personne(s) recevront ces messages automatiquement, à partir du ${first}.`) && run(startCampaign)} className={primaryBtn}>
          Lancer la campagne
        </button>
      )}
      <button type="button" disabled={pending || !ready} onClick={() => run(testCampaign)} className={secondaryBtn}>
        M’envoyer un test
      </button>
      {!active && (
        <button type="button" disabled={pending} onClick={() => confirm('Remplacer les messages de cette campagne par les textes proposés ? Tes modifications seront perdues.') && run(resetCampaignTexts)} className={secondaryBtn}>
          Reprendre les textes proposés
        </button>
      )}
      <Result state={state} />
    </div>
  );
}

export type CampaignValues = { name: string; startAt: string; dailyLimit: number; steps: { day: number; subject: string; body: string }[] };

export function CampaignForm({ id, initial, locked }: { id: string; initial: CampaignValues; locked: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(saveCampaign.bind(null, id), {});
  return (
    <form onSubmit={keepValues(action)}>
      <fieldset disabled={locked || pending} className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Nom" wide>
            <input name="name" required maxLength={120} defaultValue={initial.name} className={control} />
          </Field>
          <Field label="Premier envoi">
            <input name="startAt" type="date" required defaultValue={initial.startAt} className={control} />
          </Field>
          <Field label="Envois par jour">
            <input name="dailyLimit" type="number" min={1} max={20} required defaultValue={initial.dailyLimit} className={control} />
          </Field>
        </div>
        {initial.steps.map((s, i) => (
          <section key={i} aria-label={`Message ${i + 1}`} className="flex flex-col gap-3 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold">Message {i + 1}</h3>
              {i === 0 ? (
                <input type="hidden" name="day" value={0} />
              ) : (
                <label className="flex items-center gap-2 text-sm text-muted">
                  si pas de réponse après
                  <input name="day" type="number" min={2} max={60} required defaultValue={s.day} className={`${control} !w-20`} />
                  jours
                </label>
              )}
            </div>
            <input name="subject" required maxLength={150} defaultValue={s.subject} aria-label={`Objet du message ${i + 1}`} className={control} />
            <textarea name="body" required rows={i === 0 ? 13 : 9} maxLength={3000} defaultValue={s.body} aria-label={`Texte du message ${i + 1}`} className={`${control} h-auto py-3 leading-relaxed`} />
          </section>
        ))}
        <p className="text-xs text-muted">{'{accroche}'} est remplacé par le message écrit sur la fiche de chaque prospect, {'{nom}'} par son nom, {'{ville}'} par sa ville. Le lien pour ne plus être contacté est ajouté tout seul.</p>
      </fieldset>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        {locked ? <p className="text-sm text-muted">Mets la campagne en pause pour modifier les messages.</p> : <button type="submit" disabled={pending} className={secondaryBtn}>Enregistrer</button>}
        <Result state={state} />
      </div>
    </form>
  );
}

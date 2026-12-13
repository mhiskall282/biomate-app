import { useState, type ChangeEvent, type FormEvent } from 'react';
import { api, friendlyMessage, LANGUAGES, type Specimen } from '../api/client';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import type { Specimen as SavedSpecimen } from '../data/db';
import { searchGlossary } from '../data/glossary';
import { listSpecimens, saveSpecimen } from '../data/store';
import { useOnline, useStoreData } from '../hooks';
import { useAuth } from '../auth';
import { SignInNotice } from '../components/SignInNotice';

export function Translate() {
  const online = useOnline();
  const { user } = useAuth();
  const ready = online && user !== null;
  const [text, setText] = useState('');
  const [language, setLanguage] = useState<string>(LANGUAGES[0].code);
  const [result, setResult] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError(undefined);
    setResult(undefined);
    try {
      setResult((await api.translate(text.trim(), language)).text);
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader title="Translate" subtitle="English to Ghanaian languages (GhanaNLP Khaya)." back={{ to: '/more', label: 'More' }} />
      <SignInNotice feature="translation" />
      {!online && <ErrorBox message="You're offline. Translation needs an internet connection." />}
      <form className="card form" onSubmit={(e) => void onSubmit(e)}>
        <label htmlFor="tr-text">English text</label>
        <textarea id="tr-text" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        <label htmlFor="tr-lang">Translate to</label>
        <select id="tr-lang" value={language} onChange={(e) => setLanguage(e.target.value)}>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
        <button type="submit" className="btn" disabled={!ready || loading || !text.trim()}>
          Translate
        </button>
      </form>
      {loading && <Spinner label="Translating…" />}
      {error && <ErrorBox message={error} />}
      {result && (
        <section className="card" aria-live="polite">
          <h2>Translation</h2>
          <p className="answer-text">{result}</p>
          <p className="ai-note">Machine translation can miss scientific meaning. Keep key terms in English if unsure.</p>
        </section>
      )}
    </>
  );
}

/** Downscales a photo to keep uploads small (max 1024 px, JPEG). */
async function toSmallDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}

const noSpecimens: SavedSpecimen[] = [];

export function Identify() {
  const online = useOnline();
  const { user } = useAuth();
  const ready = online && user !== null;
  const [preview, setPreview] = useState<string>();
  const [result, setResult] = useState<Specimen>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const { data: history } = useStoreData(listSpecimens, noSpecimens);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setResult(undefined);
    setError(undefined);
    if (!file.type.startsWith('image/')) {
      setError('Please choose a photo.');
      return;
    }
    setLoading(true);
    try {
      const dataUrl = await toSmallDataUrl(file);
      setPreview(dataUrl);
      const res = await api.identify(dataUrl);
      setResult(res);
      if (res.isBiologicalSpecimen) {
        await saveSpecimen({
          commonName: res.commonName,
          scientificName: res.scientificName,
          confidencePercent: res.confidencePercent,
          description: res.description,
        });
      }
    } catch (err) {
      setError(err instanceof DOMException ? "Couldn't read that photo. Try another one." : friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader title="Identify a specimen" subtitle="Photograph a leaf, insect or slide." back={{ to: '/more', label: 'More' }} />
      <SignInNotice feature="specimen identification" />
      {!online && <ErrorBox message="You're offline. Identification needs an internet connection." />}
      <section className="card">
        <label className="btn file-btn">
          📷 Take or choose a photo
          <input type="file" accept="image/*" capture="environment" onChange={(e) => void onFile(e)} disabled={!ready || loading} />
        </label>
        <p className="muted small">Your photo is sent to the BioMate server and to OpenAI to identify it. BioMate doesn&apos;t keep it; OpenAI may keep API data for a limited time for abuse monitoring. Don&apos;t photograph people.</p>
      </section>
      {preview && <img className="preview" src={preview} alt="Your specimen photo" />}
      {loading && <Spinner label="Identifying…" />}
      {error && <ErrorBox message={error} />}
      {result && (
        <section className="card" aria-live="polite">
          {result.isBiologicalSpecimen ? (
            <>
              <h2>{result.commonName || 'Unknown specimen'}</h2>
              <p>
                <em>{result.scientificName}</em> · confidence {result.confidencePercent}%
              </p>
              <p className="muted small">
                {[result.kingdom, result.phylum, result.family].filter(Boolean).join(' › ')}
              </p>
              <p>{result.description}</p>
              {result.habitatOrCare && <p>{result.habitatOrCare}</p>}
              <p className="ai-note">AI identification can be wrong — confirm with your teacher.</p>
            </>
          ) : (
            <p>That doesn&apos;t look like a plant, animal or slide. Try another photo.</p>
          )}
        </section>
      )}
      {history.length > 0 && (
        <section className="card">
          <h2>Previous identifications</h2>
          <ul className="list">
            {history.map((s) => (
              <li key={s.id}>
                <strong>{s.commonName}</strong> <em>{s.scientificName}</em>{' '}
                <span className="muted small">· {new Date(s.createdAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function Glossary() {
  const [query, setQuery] = useState('');
  const terms = searchGlossary(query);
  return (
    <>
      <PageHeader title="Glossary" subtitle="Key biology terms — works offline." back={{ to: '/more', label: 'More' }} />
      <label className="search">
        <span className="sr-only">Search the glossary</span>
        <input type="search" placeholder="Search terms…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {terms.length === 0 && <EmptyState title={`No terms match “${query}”.`} />}
      <dl className="glossary">
        {terms.map((t) => (
          <div key={t.term}>
            <dt>{t.term}</dt>
            <dd>{t.definition}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

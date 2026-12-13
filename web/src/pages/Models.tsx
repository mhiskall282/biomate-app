import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageHeader } from '../components/ui';
import { findTopic } from '../data/curriculum';
import { partsFor } from '../data/modelParts';
import { findModel, MODELS } from '../data/models';
import { Model3D } from '../three/lazy';

export function Models() {
  return (
    <>
      <PageHeader title="3D Models" subtitle="Turn, zoom and tap the parts of cells and molecules." />
      <ul className="cards models-grid">
        {MODELS.map((m) => (
          <li key={m.id}>
            <Link className="card card-link model-card" to={`/models/${m.id}`}>
              <span className="model-emoji" aria-hidden="true">
                {m.emoji}
              </span>
              <strong>{m.title}</strong>
              <span className="muted small">{m.partCount} labelled parts</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="muted small">Simplified teaching models. Works offline once loaded.</p>
    </>
  );
}

export function ModelDetail() {
  const { modelId } = useParams();
  const model = findModel(modelId);
  const [selected, setSelected] = useState<string | null>(null);

  if (!model) {
    return (
      <>
        <PageHeader title="Model not found" back={{ to: '/models', label: '3D Models' }} />
        <EmptyState title="We couldn't find that model." />
      </>
    );
  }

  const parts = partsFor(model.id);
  const part = parts.find((p) => p.id === selected);
  const topics = model.topicIds.map((id) => findTopic(id)).filter((t) => t !== undefined);

  return (
    <>
      <PageHeader title={model.title} subtitle={model.description} back={{ to: '/models', label: '3D Models' }} />
      <section className="card viewer3d-card">
        <Model3D
          key={model.id}
          modelId={model.id}
          label={`3D model: ${model.title}. ${model.description}`}
          selectedPart={selected}
          onSelectPart={setSelected}
        />
        <p className="muted small">Drag to turn · pinch or scroll to zoom · tap a part to name it. Simplified teaching model.</p>
      </section>

      <section className="card" aria-live="polite">
        {part ? (
          <div className="part-info">
            <h2>
              <span className="swatch" style={{ background: part.color }} aria-hidden="true" /> {part.name}
            </h2>
            <p>{part.fn}</p>
          </div>
        ) : (
          <p className="muted">Tap a part in the model, or choose one below.</p>
        )}
      </section>

      <section className="card">
        <h2>Parts</h2>
        <ul className="parts-list">
          {parts.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={`part-button${p.id === selected ? ' selected' : ''}`}
                aria-pressed={p.id === selected}
                onClick={() => setSelected(p.id === selected ? null : p.id)}
              >
                <span className="swatch" style={{ background: p.color }} aria-hidden="true" />
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {topics.length > 0 && (
        <section className="card">
          <h2>Related topics</h2>
          <ul className="list">
            {topics.map((t) => (
              <li key={t.id}>
                <Link to={`/topics/${t.id}`}>{t.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

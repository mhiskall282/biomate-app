import { useRef, useState } from 'react';
import { AiPanel } from '../components/AiPanel';
import { BadgeToast } from '../components/ui';
import type { Lab } from '../data/labs';
import { awardXp, saveTrial } from '../data/store';
import { XP, type BadgeInfo } from '../logic/gamification';
import { enzymeRate, foodWeb } from '../logic/models';
import { Enzyme3D } from '../three/lazy';

function Slider(props: { id: string; label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <div className="slider">
      <label htmlFor={props.id}>
        {props.label}: <strong>{props.value}{props.unit ?? ''}</strong>
      </label>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </div>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="meter">
      <span>
        {label}: <strong>{pct}%</strong>
      </span>
      <div className="bar" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function useExploreReward() {
  const done = useRef(false);
  return () => {
    if (done.current) return;
    done.current = true;
    void awardXp(XP.labExplored);
  };
}

export function EnzymeLab({ lab }: { lab: Lab }) {
  const [inputs, setInputs] = useState({ temperature: 37, ph: 7, substrate: 50 });
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [badges, setBadges] = useState<BadgeInfo[]>([]);
  const explored = useExploreReward();
  const result = enzymeRate(inputs);
  const set = (patch: Partial<typeof inputs>) => {
    explored();
    setSaveState('idle');
    setInputs((s) => ({ ...s, ...patch }));
  };
  const summary = `Temperature ${inputs.temperature}°C, pH ${inputs.ph}, substrate ${inputs.substrate}`;

  async function save() {
    setSaveState('saving');
    try {
      const res = await saveTrial({ labId: lab.id, labTitle: lab.title, setup: summary, resultPercent: result.ratePercent, limitingFactor: result.limitingFactor });
      setBadges(res.newBadges);
      setSaveState('saved');
    } catch (err) {
      console.error('Failed to save trial', err);
      setSaveState('error');
    }
  }

  return (
    <>
      <section className="card viewer3d-card">
        <Enzyme3D
          temperature={inputs.temperature}
          ph={inputs.ph}
          substrate={inputs.substrate}
          denatured={result.denatured}
          ratePercent={result.ratePercent}
          label={`3D enzyme and substrate. ${result.denatured ? 'The active site is misshapen, so substrate molecules bounce off.' : `Substrate molecules bind the active site and leave as products; reaction rate ${result.ratePercent}%.`}`}
        />
        <p className="muted small">
          🔵 enzyme · 🟠 substrate · 🟡 products. Watch the active site change shape as you heat it or change the pH. Simplified teaching model.
        </p>
      </section>
      <section className="card">
        <Slider id="temp" label="Temperature" unit="°C" value={inputs.temperature} min={0} max={80} onChange={(v) => set({ temperature: v })} />
        <Slider id="ph" label="pH" value={inputs.ph} min={0} max={14} step={0.5} onChange={(v) => set({ ph: v })} />
        <Slider id="substrate" label="Substrate concentration" value={inputs.substrate} min={0} max={100} onChange={(v) => set({ substrate: v })} />
      </section>
      <section className="card" aria-live="polite">
        <h2>Reaction rate: {result.ratePercent}%</h2>
        <Meter label="Rate" value={result.ratePercent / 100} />
        {result.denatured ? (
          <p className="warn">⚠️ The enzyme is denatured: its active site has changed shape, so the substrate no longer fits.</p>
        ) : (
          <p>
            Limiting factor: <strong>{result.limitingFactor}</strong>
          </p>
        )}
        <button type="button" className="btn" onClick={() => void save()} disabled={saveState === 'saving'}>
          {saveState === 'saving' ? 'Saving…' : '💾 Save trial'}
        </button>
        {saveState === 'saved' && <p className="success">✓ Trial saved — see My Trials.</p>}
        {saveState === 'error' && <p className="warn">Could not save this trial on your device.</p>}
        <BadgeToast badges={badges} />
      </section>
      <AiPanel
        title="Ask about this lab"
        context={{ simulation: lab.title }}
        getSimulationState={() => `${summary}; rate ${result.ratePercent}%; ${result.denatured ? 'denatured' : `limiting: ${result.limitingFactor}`}`}
        presets={['Why does the rate fall at high temperature?', 'Explain my result']}
      />
    </>
  );
}

export function FoodWebLab({ lab }: { lab: Lab }) {
  const [p, setP] = useState({ grass: 80, grasshoppers: 60, frogs: 50, snakes: 35, hawks: 25 });
  const explored = useExploreReward();
  const r = foodWeb(p);
  const set = (patch: Partial<typeof p>) => {
    explored();
    setP((s) => ({ ...s, ...patch }));
  };
  return (
    <>
      <section className="card">
        <p className="muted">Food chain: grass → grasshoppers → frogs → snakes → hawks. Try removing the grass and predict what happens.</p>
        <Slider id="grass" label="Grass (producer)" value={p.grass} min={0} max={100} onChange={(v) => set({ grass: v })} />
        <Slider id="grasshoppers" label="Grasshoppers" value={p.grasshoppers} min={0} max={100} onChange={(v) => set({ grasshoppers: v })} />
        <Slider id="frogs" label="Frogs" value={p.frogs} min={0} max={100} onChange={(v) => set({ frogs: v })} />
        <Slider id="snakes" label="Snakes" value={p.snakes} min={0} max={100} onChange={(v) => set({ snakes: v })} />
        <Slider id="hawks" label="Hawks" value={p.hawks} min={0} max={100} onChange={(v) => set({ hawks: v })} />
      </section>
      <section className="card" aria-live="polite">
        <h2>Food available to each level</h2>
        <Meter label="Food for grasshoppers" value={r.grasshopperSupport} />
        <Meter label="Food for frogs" value={r.frogSupport} />
        <Meter label="Food for snakes (after hawk predation)" value={r.snakeSupport} />
        <Meter label="Food for hawks" value={r.hawkSupport} />
        <p className="muted small">Hawks are removing about {Math.round(r.snakePredationPressure * 100)}% of the snake population.</p>
      </section>
      <AiPanel
        title="Ask about this lab"
        context={{ simulation: lab.title }}
        getSimulationState={() => JSON.stringify({ populations: p, support: r })}
        presets={['What happens if the grass disappears?', 'Why do hawks depend on grass?']}
      />
    </>
  );
}

// Simulation models for the two labs built natively in the app.

export interface EnzymeInputs {
  temperature: number; // °C, 0–80
  ph: number; // 0–14
  substrate: number; // arbitrary units, 0–100
}

export interface EnzymeResult {
  ratePercent: number;
  denatured: boolean;
  limitingFactor: 'Temperature' | 'pH level' | 'Substrate concentration';
}

/** Ported from the prototype: bell-shaped temperature and pH factors × Michaelis–Menten saturation. */
export function enzymeRate({ temperature, ph, substrate }: EnzymeInputs): EnzymeResult {
  const denatured = temperature > 55 || ph < 3 || ph > 11;
  const tempFactor = denatured ? 0 : Math.max(0, 1 - Math.abs(temperature - 37) / 25);
  const phFactor = denatured ? 0 : Math.max(0, 1 - Math.abs(ph - 7) / 3);
  const saturation = substrate <= 0 ? 0 : substrate / (substrate + 20);
  const ratePercent = Math.round(Math.min(100, Math.max(0, tempFactor * phFactor * saturation * 100)));
  const min = Math.min(tempFactor, phFactor, saturation);
  const limitingFactor = min === tempFactor ? 'Temperature' : min === phFactor ? 'pH level' : 'Substrate concentration';
  return { ratePercent, denatured, limitingFactor };
}

export interface FoodWebInputs {
  grass: number;
  grasshoppers: number;
  frogs: number;
  snakes: number;
  hawks: number;
}

export interface FoodWebResult {
  grasshopperSupport: number;
  frogSupport: number;
  snakeSupport: number;
  hawkSupport: number;
  /** Fraction of the snake population lost to hawk predation (0–1). */
  snakePredationPressure: number;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Bottom-up food-supply model with top-down predation from hawks.
 * Prototype bug fixed: the hawk population now affects the result (audit E-11).
 * Reference populations: grass 80, grasshoppers 60, frogs 50, snakes 35, hawks 25.
 */
export function foodWeb(p: FoodWebInputs): FoodWebResult {
  const producer = clamp01((p.grass / 80) * 0.75 + 0.25 * Math.sign(p.grass));
  const grasshopperSupport = clamp01(producer);
  const frogSupport = clamp01((p.grasshoppers / 60) * grasshopperSupport);
  const snakePredationPressure = clamp01((p.hawks / 25) * 0.4);
  const snakeSupport = clamp01((p.frogs / 50) * frogSupport * (1 - snakePredationPressure));
  const hawkSupport = clamp01((p.snakes / 35) * snakeSupport);
  return { grasshopperSupport, frogSupport, snakeSupport, hawkSupport, snakePredationPressure };
}

/** Basis für die Logik aus den Entwürfen (reines JavaScript, siehe dclogic.js) */
export declare class DCLogic {
  constructor(props?: Record<string, unknown>);
  props: Record<string, unknown>;
  state: Record<string, unknown>;
  _zeichnen?: () => void;
  setState(p: Record<string, unknown> | ((s: Record<string, unknown>) => Record<string, unknown>)): void;
  forceUpdate(): void;
  componentDidMount(): void;
  componentWillUnmount(): void;
  renderVals(): Record<string, unknown>;
  /** Getipptes, das den Neuaufbau aller Fenster übersteht (Namen im Zustand) */
  behalten(): string[];
  /** Kleine Menüs des Fensters (Namen im Zustand) – Esc und ein Klick in ein anderes Fenster schließen sie */
  menues(): string[];
  /** Aufgeklappte Teile – nur Esc schließt sie */
  klappen(): string[];
  /** Offenes davon schließen; true = es war etwas offen */
  offenesZu(felder: string[]): boolean;
}

// Basis für die Logik aus den Entwürfen (dort „class Component extends DCLogic“).
// setState wie im Entwurf: Zustand mischen, dann einmal (gebündelt) neu zeichnen.
/* eslint-disable */
export class DCLogic {
  constructor(props) {
    this.props = props || {};
    this.state = {};
    this._plan = false;
  }
  setState(p) {
    const neu = typeof p === 'function' ? p(this.state) : p;
    this.state = Object.assign({}, this.state, neu);
    if (this._plan) return;
    this._plan = true;
    Promise.resolve().then(() => { this._plan = false; if (this._zeichnen) this._zeichnen(); });
  }
  forceUpdate() { this.setState({}); }
  componentDidMount() {}
  componentWillUnmount() {}
  renderVals() { return {}; }
  // Getipptes, das den Neuaufbau aller Fenster (andere Anordnung) übersteht (Namen im Zustand, siehe einbinden.ts)
  behalten() { return []; }
  // Kleine Menüs und aufgeklappte Teile dieses Fensters (Namen im Zustand): Esc schließt sie, Menüs auch ein Klick in ein anderes Fenster (ui/escVorrang.ts)
  menues() { return []; }
  klappen() { return []; }
  offenesZu(felder) {
    const auf = felder.filter((f) => this.state[f]);
    if (auf.length) this.setState(Object.fromEntries(auf.map((f) => [f, null])));
    return auf.length > 0;
  }
}

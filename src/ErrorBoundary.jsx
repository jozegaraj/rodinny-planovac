import { Component } from 'react';

// Ak aplikácia narazí na chybu, namiesto bielej obrazovky ukáže jej popis.
export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('Chyba aplikácie', error, info?.componentStack); this.setState({ stack: info?.componentStack }); }
  render() {
    const { error, stack } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="center-screen">
        <div className="card narrow stack">
          <h1>Niečo sa pokazilo</h1>
          <p className="muted">Aplikácia narazila na chybu. Pošlite, prosím, snímku tejto obrazovky, aby sme ju mohli opraviť.</p>
          <pre className="error-box">{String(error?.message || error)}{'\n'}{(stack || error?.stack || '').split('\n').slice(0, 8).join('\n')}</pre>
          <button className="btn primary" onClick={() => location.reload()}>Skúsiť znova</button>
        </div>
      </div>
    );
  }
}

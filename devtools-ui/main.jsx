import React from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from '@redux-devtools/app';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('DevTools Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', fontFamily: 'monospace' }}>
          <h2>Waiting for Redux connection...</h2>
          <p>Make sure your extension is running and connected to the RemoteDevTools server.</p>
          <button onClick={() => window.location.reload()}>Reload</button>
        </div>
      );
    }

    return this.props.children;
  }
}

const root = createRoot(document.getElementById('root'));

root.render(
  <ErrorBoundary>
    <Root
      socketOptions={{
        hostname: 'localhost',
        port: 18000,
        autoReconnect: true,
        secure: false,
      }}
      noButtonBar={false}
    />
  </ErrorBoundary>
);

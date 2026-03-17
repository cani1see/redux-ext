  import React, { useEffect, useState } from 'react';
import { createStore, StoreEnhancer } from 'redux';
import { Provider } from 'react-redux';
import { createDevTools } from '@redux-devtools/core';
import { InspectorMonitor } from '@redux-devtools/inspector-monitor';
import { LogMonitor } from '@redux-devtools/log-monitor';
import { ChartMonitor } from '@redux-devtools/chart-monitor';
import { DockMonitor } from '@redux-devtools/dock-monitor';

interface DevToolsMessage {
  type: 'ACTION' | 'STATE' | 'INIT';
  action?: {
    type: string;
    payload?: any;
    meta?: any;
  };
  state?: any;
  timestamp: number;
}

// 创建包含多个 monitor 的 DevTools
const DevTools = createDevTools(
  <DockMonitor
    toggleVisibilityKey="ctrl-h"
    changePositionKey="ctrl-q"
    changeMonitorKey="ctrl-m"
    defaultIsVisible={true}
    defaultPosition="bottom"
  >
    <InspectorMonitor
      dataTypeKey={Symbol.for('__serializedType__')}
      theme="tomorrow"
      invertTheme={false}
    />
    <LogMonitor theme="tomorrow" />
    {/*// @ts-ignore*/}
    <ChartMonitor theme="tomorrow" invertTheme />
  </DockMonitor>
);

// DevTools 内部使用的 reducer
function monitoredReducer(state: any = null, action: any) {
  switch (action.type) {
    case '@@DEVTOOLS/INIT':
      return action.payload;
    case '@@DEVTOOLS/UPDATE':
      return action.payload;
    default:
      return action.nextState !== undefined ? action.nextState : state;
  }
}

const DevToolsApp: React.FC = () => {
  const [store, setStore] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    console.log('[DevTools] Initializing...');

    // 创建带有 DevTools enhancer 的 store
    const enhancer = DevTools.instrument() as StoreEnhancer;
    const devToolsStore = createStore(monitoredReducer, null, enhancer);

    setStore(devToolsStore);

    // 监听来自 background 的消息
    const messageListener = (message: any) => {
      if (message.target === 'REDUX_DEVTOOLS') {
        const payload = message.payload as DevToolsMessage;

        if (payload.type === 'INIT') {
          console.log('[DevTools] Received INIT');
          setIsConnected(true);
          devToolsStore.dispatch({
            type: '@@DEVTOOLS/INIT',
            payload: payload.state
          });
        } else if (payload.type === 'ACTION') {
          console.log('[DevTools] Received ACTION', payload.action?.type);
          devToolsStore.dispatch({
            type: payload.action?.type || 'UNKNOWN_ACTION',
            payload: payload.action?.payload,
            meta: payload.action?.meta,
            nextState: payload.state
          });
        }
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);

    // 主动请求当前状态
    chrome.runtime.sendMessage({ type: 'DEVTOOLS_REQUEST_STATE' }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('[DevTools] Error:', chrome.runtime.lastError);
        return;
      }
      if (response?.target === 'REDUX_DEVTOOLS') {
        const payload = response.payload as DevToolsMessage;
        console.log('[DevTools] Received initial state');
        setIsConnected(true);
        devToolsStore.dispatch({
          type: '@@DEVTOOLS/INIT',
          payload: payload.state
        });
      }
    });

    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
    };
  }, []);

  if (!store || !isConnected) {
    return (
      <div style={styles.loading}>
        <div>
          <p>正在连接到 Redux Store...</p>
          <p style={{ fontSize: '14px', marginTop: '10px' }}>
            请确保 background script 已启动
          </p>
        </div>
      </div>
    );
  }

  return (
    <Provider store={store}>
      <div style={styles.container}>
        <div style={styles.header}>
          <span style={styles.title}>Redux DevTools</span>
          <div style={styles.shortcuts}>
            <span style={styles.shortcut}>Ctrl+H: Toggle</span>
            <span style={styles.shortcut}>Ctrl+Q: Position</span>
            <span style={styles.shortcut}>Ctrl+M: Switch Monitor (Inspector/Log/Chart)</span>
          </div>
        </div>
        <div style={styles.devtoolsWrapper}>
          <DevTools />
        </div>
      </div>
    </Provider>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: '100%',
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#1e1e1e',
  },
  header: {
    height: '40px',
    backgroundColor: '#252526',
    borderBottom: '1px solid #3e3e42',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 16px',
  },
  title: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#d4d4d4',
  },
  shortcuts: {
    display: 'flex',
    gap: '16px',
  },
  shortcut: {
    fontSize: '11px',
    color: '#858585',
  },
  devtoolsWrapper: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    fontFamily: 'sans-serif',
    fontSize: '16px',
    color: '#d4d4d4',
    backgroundColor: '#1e1e1e',
  },
};

export default DevToolsApp;

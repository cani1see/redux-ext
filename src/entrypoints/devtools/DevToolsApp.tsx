import React, { useEffect, useState } from 'react';
import { createStore, StoreEnhancer } from 'redux';
import { Provider } from 'react-redux';
import { createDevTools } from 'redux-devtools';
import { InspectorMonitor } from '@redux-devtools/inspector-monitor';
import { instrument } from '@redux-devtools/instrument';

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

// 创建 DevTools 组件 - 使用 InspectorMonitor
const DevTools = createDevTools(
  <InspectorMonitor theme="tomorrow" />
);

// DevTools 内部使用的 reducer - 它会被 instrument 包装
function monitoredReducer(state: any = null, action: any) {
  // 这个 reducer 会接收所有从 background 转发过来的 actions
  // instrument 会自动记录这些 actions 和对应的 states
  switch (action.type) {
    case '@@DEVTOOLS/INIT':
      return action.payload;
    case '@@DEVTOOLS/UPDATE':
      return action.payload;
    default:
      // 对于其他 action，返回 action 中携带的 nextState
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
          // 初始化 state
          devToolsStore.dispatch({
            type: '@@DEVTOOLS/INIT',
            payload: payload.state
          });
        } else if (payload.type === 'ACTION') {
          console.log('[DevTools] Received ACTION', payload.action?.type);
          // 转发 action，并携带新的 state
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
        <DevTools />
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

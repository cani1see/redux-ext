import { Middleware, Action, AnyAction } from '@reduxjs/toolkit';

// DevTools 消息类型
export interface DevToolsAction {
  type: string;
  payload?: any;
  meta?: any;
}

export interface DevToolsMessage {
  type: 'ACTION' | 'STATE' | 'INIT';
  action?: DevToolsAction;
  state?: any;
  timestamp: number;
}

let storeInstance: any = null;

// 创建一个 middleware 来拦截所有 actions 并转发到 devtools 页面
export const devToolsBridgeMiddleware: Middleware = (store) => (next) => (action) => {
  // 保存 store 实例
  if (!storeInstance) {
    storeInstance = store;
  }

  // 先执行 action
  const result = next(action);

  // 获取更新后的 state
  const state = store.getState();

  // 广播到所有 devtools 页面
  broadcastToDevTools({
    type: 'ACTION',
    action: action as DevToolsAction,
    state,
    timestamp: Date.now(),
  });

  return result;
};

// 广播消息到所有 devtools 页面
function broadcastToDevTools(message: DevToolsMessage) {
  // 使用 chrome.runtime.sendMessage 广播
  // 注意：这会发送到所有监听的页面，包括 devtools
  chrome.runtime.sendMessage({
    target: 'REDUX_DEVTOOLS',
    payload: message,
  }).catch(() => {
    // 忽略错误（可能没有 devtools 页面在监听）
  });
}

// 初始化时发送当前状态
export function initDevToolsBridge(store: any) {
  storeInstance = store;
  broadcastToDevTools({
    type: 'INIT',
    state: store.getState(),
    timestamp: Date.now(),
  });
}

// 处理来自 devtools 的请求
export function setupDevToolsMessageListener() {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'DEVTOOLS_REQUEST_STATE' && storeInstance) {
      // DevTools 页面请求当前状态
      const response = {
        target: 'REDUX_DEVTOOLS',
        payload: {
          type: 'INIT',
          state: storeInstance.getState(),
          timestamp: Date.now(),
        } as DevToolsMessage
      };
      sendResponse(response);
      return true;
    }
  });
}

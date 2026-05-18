import {createWrapStore} from 'webext-redux';
import {combineReducers, configureStore} from "@reduxjs/toolkit";
import {slices} from "./slices";
import { createLogger } from "redux-logger";
import { persistReducer, persistStore } from "redux-persist";
import autoMergeLevel2 from "redux-persist/es/stateReconciler/autoMergeLevel2";
import {appStorageInstance} from "@/app/common/utils/indexeddb.ts";
import {onStoreReady} from "@/background/onStoreReady.ts";
import { devToolsBridgeMiddleware, initDevToolsBridge, setupDevToolsMessageListener } from '@/background/devtools-bridge';

const logger = createLogger();


const rootReducer = combineReducers(slices);
export type RawState = ReturnType<typeof rootReducer>;

const persistConfig = {
  key: "root",
  storage: appStorageInstance,
  stateReconciler: autoMergeLevel2,
  debug: false,
  serialize: false,
  deserialize: false,
  writeFailHandler: (err: Error) => {
    console.error("redux persist write fail", err.message);
  },
};

const serializableCheckConfig = {
  serializableCheck: {
    ignoredActions: ["persist/PERSIST", "persist/REHYDRATE", "persist/FLUSH", "persist/PAUSE", "persist/PURGE", "persist/REGISTER"],
  },
};

const persistedReducer = persistReducer<RawState>(persistConfig, rootReducer);
export type BackgroundState = ReturnType<typeof persistedReducer>;

const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) => {
    const middleware = getDefaultMiddleware(serializableCheckConfig);

    if (process.env.NODE_ENV !== "production") {
      // 添加 devtools bridge middleware 和 logger
      return middleware.concat(devToolsBridgeMiddleware, logger);
    }
    return middleware.concat(devToolsBridgeMiddleware);
  },
  devTools: false,
})
const wrapStore = createWrapStore();
wrapStore(store);
const persistor = persistStore(store);
export type BackgroundDispatch = typeof store.dispatch;

persistor.subscribe(() => {
  if (persistor.getState().bootstrapped) {
    onStoreReady();
    initDevToolsBridge(store);
  }
});

// 监听 devtools 页面的主动请求
setupDevToolsMessageListener();

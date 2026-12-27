import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice.ts';
import projectsReducer from './projectsSlice.ts';
import assetsReducer from './assetsSlice.ts';
import uiReducer from './uiSlice.ts';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    projects: projectsReducer,
    assets: assetsReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

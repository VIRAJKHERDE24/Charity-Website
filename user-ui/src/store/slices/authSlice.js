// src/store/slices/authSlice.js

import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:            JSON.parse(localStorage.getItem('user')) || null,
    isAuthenticated: !!localStorage.getItem('access_token'),
  },
  reducers: {
    setCredentials: (state, { payload }) => {
      state.user            = payload.user;
      state.isAuthenticated = true;
      localStorage.setItem('access_token', payload.access);
      localStorage.setItem('refresh_token', payload.refresh);
      localStorage.setItem('user', JSON.stringify(payload.user));
    },
    logout: (state) => {
      state.user            = null;
      state.isAuthenticated = false;
      localStorage.clear();
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
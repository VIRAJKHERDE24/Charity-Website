// src/store/slices/notificationSlice.js

import { createSlice } from '@reduxjs/toolkit';

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { unread_count: 0 },
  reducers: {
    setUnreadCount: (state, action) => {
      state.unread_count = action.payload;
    },
  },
});

export const { setUnreadCount } = notificationSlice.actions;
export default notificationSlice.reducer;
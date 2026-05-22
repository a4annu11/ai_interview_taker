import { createSlice } from '@reduxjs/toolkit';

const initialState: any = {
  isAuthenticated: false,
  currentUser: null,
  token: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    login: (state, action) => {
      state.isAuthenticated = true;
      state.currentUser = action.payload.user;
      state.token = action.payload.token;
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.currentUser = null;
      state.token = null;
    },
    updateUser: (state, action) => {
      state.currentUser = { ...state.currentUser, ...action.payload };
    }
  },
});

export const { login, logout, updateUser } = authSlice.actions;
export default authSlice.reducer;

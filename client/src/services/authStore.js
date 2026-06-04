import { create } from 'zustand';
import { authAPI, userAPI } from './api';

const useAuthStore = create((set) => ({
  user: null,
  isLoading: false,
  error: null,

  register: async (email, password, firstName, lastName) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authAPI.register({
        email,
        password,
        firstName,
        lastName,
      });
      set({ user: res.data.user, isLoading: false });
      return res.data;
    } catch (err) {
      const error = err.response?.data?.error || 'Registration failed';
      set({ error, isLoading: false });
      throw error;
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authAPI.login({ email, password });
      set({ user: res.data.user, isLoading: false });
      return res.data;
    } catch (err) {
      const error = err.response?.data?.error || 'Login failed';
      set({ error, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authAPI.logout();
      set({ user: null, isLoading: false });
    } catch (err) {
      console.error('Logout error:', err);
      set({ isLoading: false });
    }
  },

  fetchProfile: async () => {
    set({ isLoading: true });
    try {
      const res = await userAPI.getProfile();
      set({ user: res.data, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  updateProfile: async (firstName, lastName) => {
    set({ isLoading: true });
    try {
      const res = await userAPI.updateProfile({ firstName, lastName });
      set({ user: res.data.user, isLoading: false });
      return res.data;
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  setUser: (user) => set({ user }),
  clearError: () => set({ error: null }),
}));

export default useAuthStore;

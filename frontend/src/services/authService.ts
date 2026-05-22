import { api } from "@/lib/apiClient";
import { store } from "@/redux/store";
import { login, logout as logoutAction } from "@/redux/slices/authSlice";
import { auth } from "@/lib/firebase";

export const authService = {
  /**
   * Authenticates user with the backend using a Firebase ID token.
   * On success, updates local storage and Redux store.
   */
  authenticateWithBackend: async (firebaseToken: string) => {
    try {
      const response = await api.post("/auth/authenticate", { firebaseToken });

      const { user, token } = response.data;

      // Store in local storage for persistence across reloads
      if (typeof window !== "undefined") {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
      }

      // Update Redux state
      store.dispatch(login({ user, token }));

      return response.data;
    } catch (error) {
      console.error("Backend authentication failed:", error);
      throw error;
    }
  },

  /**
   * Signs out the user from both Firebase and the backend (local state)
   */
  logout: async () => {
    try {
      // Sign out from Firebase
      await auth.signOut();
    } catch (error) {
      console.error("Firebase logout error", error);
    } finally {
      // Clear local state
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
      store.dispatch(logoutAction());
    }
  }
};

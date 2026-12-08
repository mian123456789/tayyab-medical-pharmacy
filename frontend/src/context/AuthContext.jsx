import { createContext, useContext, useState } from "react";
import api, { setAuthToken } from "../api";

const AuthContext = createContext(null);


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const saveUser = (data) => {
    setAuthToken(data.token);
    setUser(data);
  };

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    saveUser(data);
    return data;
  };

  const register = async (form) => {
    const { data } = await api.post("/auth/register", form);
    saveUser(data);
    return data;
  };

  const logout = () => {
    setAuthToken(null);
    localStorage.removeItem("cart");
    if (user?._id) localStorage.removeItem(`cart:${user._id}`);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

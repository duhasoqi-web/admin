import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authApi, setToken, clearToken, getToken } from "@/lib/api";

// تعريف واجهة بيانات المستخدم
interface AuthUser {
  token: string;
  userName?: string;
  role?: string; // أضفت حقل الدور هنا
  permissions?: string[]; 
  [key: string]: any;
}

// تعريف واجهة السياق (Context)
interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // تحديث التوقيع هنا ليستقبل 3 وسائط
  login: (userName: string, password: string, role: string) => Promise<void>;
  logout: () => void;
  hasPermission: (permName: string) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    const savedUser = localStorage.getItem("auth_user");
    
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error("Failed to parse saved user:", error);
        clearToken();
        localStorage.removeItem("auth_user");
      }
    }
    setIsLoading(false);
  }, []);

  // إضافة وسيط role هنا
  const login = async (userName: string, password: string, role: string) => {
    try {
      // إرسال الحقول الثلاثة إلى الـ API
      const res = await authApi.login({ userName, password, role });
      
      const token = res.token || res.accessToken || (typeof res === 'string' ? res : null);
      
      if (token) {
        setToken(token);
        const userData: AuthUser = { 
          ...res, 
          token,
          role: res.role || role, // تخزين الدور القادم من السيرفر أو المختار
          permissions: res.permissions || [] 
        };
        localStorage.setItem("auth_user", JSON.stringify(userData));
        setUser(userData);
      } else {
        throw new Error("Invalid response from server: No token found");
      }
    } catch (error: any) {
      // لا يفضل عمل logout هنا إلا إذا كان الخطأ متعلق بالتوكن المنتهي
      // لكن سأتركها كما هي بناءً على منطقك الأصلي
      throw error; 
    }
  };

  const logout = () => {
    clearToken();
    setUser(null);
    localStorage.removeItem("auth_user");
  };

  const hasPermission = (permName: string) => {
    if (!user || !user.permissions) return false;
    
    // فحص إذا كان المستخدم Admin أو SuperAdmin لإعطائه صلاحية كاملة
    if (user.userName === "admin" || user.groupName === "SuperAdmin") return true;

    return user.permissions.includes(permName);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
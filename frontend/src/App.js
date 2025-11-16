import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Shield, Key, Users, FolderKanban, LogOut, Check, X, Plus, Download, Eye, EyeOff, Trash2, Power } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const response = await axios.get(`${API}/auth/user`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("token");
      }
    }
    setLoading(false);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    toast.success("Logout realizado com sucesso");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="animate-pulse text-xl font-semibold text-slate-600">Carregando...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLogin={checkAuth} />;
  }

  if (user.access_level === "admin") {
    return <AdminDashboard user={user} onLogout={logout} />;
  }

  if (user.access_level === "empresarial") {
    return <EmpresarialDashboard user={user} onLogout={logout} />;
  }

  return <ClientDashboard user={user} onLogout={logout} />;
}

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/login`, { email, password });
      localStorage.setItem("token", response.data.access_token);
      toast.success("Login realizado com sucesso!");
      onLogin();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Credenciais inválidas");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50">
      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-6xl w-full grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Branding */}
          <div className="text-center lg:text-left space-y-6">
            <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-sm px-6 py-3 rounded-full shadow-sm">
              <Shield className="w-8 h-8 text-teal-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">LicenseGuard</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-800 leading-tight">
              Gerencie suas<br />licenças com<br />segurança
            </h1>
            <p className="text-lg text-slate-600 max-w-md">
              Sistema completo de gestão de licenças para seus produtos digitais. Controle, valide e monitore em tempo real.
            </p>
          </div>

          {/* Right Side - Login Form */}
          <Card className="w-full max-w-md mx-auto shadow-2xl border-0" data-testid="login-card">
            <CardHeader className="space-y-2 pb-4">
              <CardTitle className="text-2xl font-bold text-slate-800">Entrar na plataforma</CardTitle>
              <CardDescription className="text-slate-600">Entre com suas credenciais para acessar o sistema</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-700 font-medium">Email</Label>
                  <Input
                    id="email"
                    data-testid="login-email-input"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-slate-700 font-medium">Senha</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      data-testid="login-password-input"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      data-testid="toggle-password-visibility"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <Button
                  type="submit"
                  data-testid="login-submit-button"
                  className="w-full h-11 bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white font-semibold shadow-lg transition-all"
                  disabled={loading}
                >
                  {loading ? "Entrando..." : "Entrar"}
                </Button>
              </form>
              <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-600 font-medium mb-2">Credenciais de teste:</p>
                <p className="text-xs text-slate-500">Admin: admin@license.com / admin123</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 px-4 bg-white/60 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 mb-3">Escolha seu plano</h2>
            <p className="text-lg text-slate-600">Selecione o plano ideal para suas necessidades</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Free Plan */}
            <Card className="border-2 border-slate-200 hover:border-slate-300 transition-all hover:shadow-lg" data-testid="plan-free">
              <CardHeader>
                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-slate-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-800">Grátis</CardTitle>
                <CardDescription className="text-slate-600">Para começar sem compromisso</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-slate-800">R$ 0</span>
                  <span className="text-slate-600">/mês</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Acesso a projetos gratuitos</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Geração de licenças básicas</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Painel de controle simplificado</span>
                </div>
                <div className="flex items-start gap-2">
                  <X className="w-5 h-5 text-slate-300 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-400">Projetos pagos</span>
                </div>
              </CardContent>
            </Card>

            {/* VIP Plan */}
            <Card className="border-2 border-teal-500 hover:border-teal-600 transition-all shadow-xl hover:shadow-2xl relative" data-testid="plan-vip">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-teal-600 to-blue-600 text-white text-xs font-bold px-4 py-1 rounded-full">
                POPULAR
              </div>
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-teal-100 to-blue-100 rounded-xl flex items-center justify-center mb-4">
                  <Key className="w-6 h-6 text-teal-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-800">VIP</CardTitle>
                <CardDescription className="text-slate-600">Para profissionais</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-slate-800">R$ 99</span>
                  <span className="text-slate-600">/mês</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Acesso a projetos gratuitos</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600 font-semibold">Acesso a projetos pagos</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Licenças ilimitadas</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Suporte prioritário</span>
                </div>
              </CardContent>
            </Card>

            {/* Empresarial Plan */}
            <Card className="border-2 border-purple-300 hover:border-purple-400 transition-all hover:shadow-lg" data-testid="plan-empresarial">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl flex items-center justify-center mb-4">
                  <FolderKanban className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-800">Empresarial</CardTitle>
                <CardDescription className="text-slate-600">Para empresas com projetos próprios</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-slate-800">R$ 299</span>
                  <span className="text-slate-600">/mês</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600 font-semibold">Crie seus próprios projetos</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600 font-semibold">Projetos privados exclusivos</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Licenças ilimitadas</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Sistema completo de validação</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("licenses");
  const [licenses, setLicenses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      if (activeTab === "licenses") {
        const res = await axios.get(`${API}/licenses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setLicenses(res.data);
      } else if (activeTab === "projects") {
        const res = await axios.get(`${API}/projects`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProjects(res.data);
      } else if (activeTab === "users") {
        const res = await axios.get(`${API}/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUsers(res.data);
      }
    } catch (error) {
      toast.error("Erro ao carregar dados");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50" data-testid="admin-dashboard">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-teal-600" />
            <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">LicenseGuard</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-800">{user.email}</p>
              <Badge className="bg-gradient-to-r from-teal-600 to-blue-600 text-white border-0 text-xs" data-testid="user-role-badge">Admin</Badge>
            </div>
            <Button
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="gap-2"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Painel Administrativo</h1>
          <p className="text-slate-600">Gerencie usuários, projetos e licenças do sistema</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/80 backdrop-blur-sm p-1 h-auto gap-2" data-testid="admin-tabs">
            <TabsTrigger value="licenses" className="data-[state=active]:bg-teal-600 data-[state=active]:text-white px-6 py-2.5" data-testid="tab-licenses">
              <Key className="w-4 h-4 mr-2" />
              Licenças
            </TabsTrigger>
            <TabsTrigger value="projects" className="data-[state=active]:bg-teal-600 data-[state=active]:text-white px-6 py-2.5" data-testid="tab-projects">
              <FolderKanban className="w-4 h-4 mr-2" />
              Projetos
            </TabsTrigger>
            <TabsTrigger value="users" className="data-[state=active]:bg-teal-600 data-[state=active]:text-white px-6 py-2.5" data-testid="tab-users">
              <Users className="w-4 h-4 mr-2" />
              Usuários
            </TabsTrigger>
          </TabsList>

          <TabsContent value="licenses">
            <LicensesTab licenses={licenses} projects={projects} onRefresh={loadData} isAdmin={true} />
          </TabsContent>

          <TabsContent value="projects">
            <ProjectsTab projects={projects} onRefresh={loadData} />
          </TabsContent>

          <TabsContent value="users">
            <UsersTab users={users} onRefresh={loadData} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function EmpresarialDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("licenses");
  const [licenses, setLicenses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      if (activeTab === "licenses") {
        const res = await axios.get(`${API}/licenses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setLicenses(res.data);
      } else if (activeTab === "projects") {
        const res = await axios.get(`${API}/projects`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProjects(res.data);
      }
    } catch (error) {
      toast.error("Erro ao carregar dados");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-purple-50" data-testid="empresarial-dashboard">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-purple-600" />
            <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">LicenseGuard</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-800">{user.email}</p>
              <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0 text-xs" data-testid="user-role-badge">Empresarial</Badge>
            </div>
            <Button
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="gap-2"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Painel Empresarial</h1>
          <p className="text-slate-600">Gerencie seus projetos privados e licenças</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/80 backdrop-blur-sm p-1 h-auto gap-2" data-testid="empresarial-tabs">
            <TabsTrigger value="licenses" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white px-6 py-2.5" data-testid="tab-licenses">
              <Key className="w-4 h-4 mr-2" />
              Licenças
            </TabsTrigger>
            <TabsTrigger value="projects" className="data-[state=active]:bg-purple-600 data-[state=active]:text-white px-6 py-2.5" data-testid="tab-projects">
              <FolderKanban className="w-4 h-4 mr-2" />
              Meus Projetos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="licenses">
            <LicensesTab licenses={licenses} projects={projects} onRefresh={loadData} isAdmin={false} />
          </TabsContent>

          <TabsContent value="projects">
            <ProjectsTab projects={projects} onRefresh={loadData} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function ClientDashboard({ user, onLogout }) {
  const [licenses, setLicenses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      const [licensesRes, projectsRes] = await Promise.all([
        axios.get(`${API}/licenses`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/projects`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setLicenses(licensesRes.data);
      setProjects(projectsRes.data);
    } catch (error) {
      toast.error("Erro ao carregar dados");
    }
    setLoading(false);
  };

  const availableProjects = projects.filter(p => 
    user.access_level === "vip" || p.type === "gratuito"
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50" data-testid="client-dashboard">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-teal-600" />
            <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">LicenseGuard</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-800">{user.email}</p>
              <Badge 
                className={
                  user.access_level === "vip" 
                    ? "bg-gradient-to-r from-teal-600 to-blue-600 text-white border-0 text-xs" 
                    : "bg-slate-600 text-white border-0 text-xs"
                } 
                data-testid="user-role-badge"
              >
                {user.access_level.toUpperCase()}
              </Badge>
            </div>
            <Button
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="gap-2"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Minhas Licenças</h1>
          <p className="text-slate-600">Gerencie e gere novas licenças para seus projetos</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white/80 backdrop-blur-sm border-2 border-teal-100">
            <CardHeader className="pb-3">
              <CardDescription className="text-slate-600">Total de Licenças</CardDescription>
              <CardTitle className="text-4xl font-bold text-teal-600" data-testid="total-licenses-count">{licenses.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white/80 backdrop-blur-sm border-2 border-green-100">
            <CardHeader className="pb-3">
              <CardDescription className="text-slate-600">Licenças Ativas</CardDescription>
              <CardTitle className="text-4xl font-bold text-green-600" data-testid="active-licenses-count">
                {licenses.filter(l => l.is_active).length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white/80 backdrop-blur-sm border-2 border-blue-100">
            <CardHeader className="pb-3">
              <CardDescription className="text-slate-600">Projetos Disponíveis</CardDescription>
              <CardTitle className="text-4xl font-bold text-blue-600" data-testid="available-projects-count">{availableProjects.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <LicensesTab licenses={licenses} projects={availableProjects} onRefresh={loadData} isAdmin={false} />
      </main>
    </div>
  );
}

function LicensesTab({ licenses, projects, onRefresh, isAdmin }) {
  const [showGenerate, setShowGenerate] = useState(false);

  return (
    <Card className="bg-white/80 backdrop-blur-sm" data-testid="licenses-tab-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-2xl font-bold text-slate-800">Licenças</CardTitle>
          <CardDescription className="text-slate-600">Visualize e gerencie suas licenças</CardDescription>
        </div>
        <Dialog open={showGenerate} onOpenChange={setShowGenerate}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white gap-2" data-testid="open-generate-license-dialog">
              <Plus className="w-4 h-4" />
              Gerar Nova Licença
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="generate-license-dialog">
            <GenerateLicenseForm projects={projects} onSuccess={() => { setShowGenerate(false); onRefresh(); }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {licenses.length === 0 ? (
            <div className="text-center py-12 text-slate-500" data-testid="no-licenses-message">
              <Key className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>Nenhuma licença encontrada</p>
            </div>
          ) : (
            licenses.map((license) => (
              <LicenseCard key={license.id} license={license} projects={projects} onRefresh={onRefresh} isAdmin={isAdmin} />
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function LicenseCard({ license, projects, onRefresh, isAdmin }) {
  const [showKey, setShowKey] = useState(false);
  const project = projects.find(p => p.id === license.projectId);
  const token = localStorage.getItem("token");

  const toggleStatus = async () => {
    try {
      await axios.patch(`${API}/licenses/${license.id}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Status atualizado com sucesso");
      onRefresh();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const deleteLicense = async () => {
    if (!window.confirm("Tem certeza que deseja excluir esta licença?")) return;
    try {
      await axios.delete(`${API}/licenses/${license.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Licença excluída com sucesso");
      onRefresh();
    } catch (error) {
      toast.error("Erro ao excluir licença");
    }
  };

  const downloadKey = () => {
    const keyData = {
      key: license.license_key,
      project_code: project?.project_code || "N/A"
    };
    const blob = new Blob([JSON.stringify(keyData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prod.key";
    a.click();
    toast.success("Arquivo prod.key baixado com sucesso");
  };

  const isExpired = new Date(license.expiration_date) < new Date();

  return (
    <div className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-all bg-white" data-testid="license-card">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-semibold text-slate-800" data-testid="license-project-name">{project?.name || "Projeto Desconhecido"}</h3>
            <Badge variant={project?.type === "pago" ? "default" : "secondary"} className="text-xs" data-testid="license-project-type">
              {project?.type || "N/A"}
            </Badge>
          </div>
          <p className="text-sm text-slate-600" data-testid="license-domain">
            <span className="font-medium">Domínio:</span> {license.domain_or_identifier}
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-medium">Expira em:</span> {new Date(license.expiration_date).toLocaleDateString("pt-BR")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={toggleStatus}
            size="sm"
            variant="outline"
            className="gap-1"
            data-testid="toggle-license-status-button"
          >
            <Power className="w-4 h-4" />
            {license.is_active ? <Check className="w-4 h-4 text-green-600" /> : <X className="w-4 h-4 text-red-600" />}
          </Button>
          <Button
            onClick={deleteLicense}
            size="sm"
            variant="outline"
            className="gap-1 text-red-600 hover:bg-red-50"
            data-testid="delete-license-button"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge className={license.is_active && !isExpired ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"} data-testid="license-status-badge">
          {license.is_active ? (isExpired ? "Expirada" : "Ativa") : "Inativa"}
        </Badge>
        <Button
          onClick={() => setShowKey(!showKey)}
          size="sm"
          variant="ghost"
          className="gap-1 text-xs"
          data-testid="toggle-show-key-button"
        >
          {showKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          {showKey ? "Ocultar" : "Ver"} Chave
        </Button>
        <Button
          onClick={downloadKey}
          size="sm"
          variant="ghost"
          className="gap-1 text-xs"
          data-testid="download-key-button"
        >
          <Download className="w-3 h-3" />
          Baixar prod.key
        </Button>
      </div>
      {showKey && (
        <div className="mt-3 p-3 bg-slate-50 rounded border border-slate-200">
          <p className="text-xs font-mono text-slate-600 break-all" data-testid="license-key-display">{license.license_key}</p>
        </div>
      )}
    </div>
  );
}

function GenerateLicenseForm({ projects, onSuccess }) {
  const [projectId, setProjectId] = useState("");
  const [domain, setDomain] = useState("");
  const [days, setDays] = useState("365");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      await axios.post(`${API}/licenses/generate`, {
        projectId,
        domain_or_identifier: domain,
        expiration_days: parseInt(days)
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Licença gerada com sucesso!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao gerar licença");
    }
    setLoading(false);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold text-slate-800">Gerar Nova Licença</DialogTitle>
        <DialogDescription className="text-slate-600">Preencha os dados para gerar uma nova licença</DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="project" className="text-slate-700 font-medium">Projeto</Label>
          <Select value={projectId} onValueChange={setProjectId} required>
            <SelectTrigger data-testid="select-project-trigger">
              <SelectValue placeholder="Selecione um projeto" />
            </SelectTrigger>
            <SelectContent data-testid="select-project-content">
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id} data-testid={`project-option-${project.id}`}>
                  {project.name} ({project.type})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="domain" className="text-slate-700 font-medium">Domínio ou Identificador</Label>
          <Input
            id="domain"
            data-testid="domain-input"
            placeholder="exemplo.com ou bot_id_123"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days" className="text-slate-700 font-medium">Validade (dias)</Label>
          <Input
            id="days"
            data-testid="expiration-days-input"
            type="number"
            placeholder="365"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            required
          />
        </div>
        <Button
          type="submit"
          data-testid="generate-license-submit-button"
          className="w-full bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white font-semibold"
          disabled={loading}
        >
          {loading ? "Gerando..." : "Gerar Licença"}
        </Button>
      </form>
    </>
  );
}

function ProjectsTab({ projects, onRefresh }) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  return (
    <Card className="bg-white/80 backdrop-blur-sm" data-testid="projects-tab-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-2xl font-bold text-slate-800">Projetos</CardTitle>
          <CardDescription className="text-slate-600">Gerencie os projetos do sistema</CardDescription>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white gap-2" data-testid="open-create-project-dialog">
              <Plus className="w-4 h-4" />
              Novo Projeto
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="create-project-dialog">
            <ProjectForm project={null} onSuccess={() => { setShowCreate(false); onRefresh(); }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {projects.length === 0 ? (
            <div className="text-center py-12 text-slate-500" data-testid="no-projects-message">
              <FolderKanban className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>Nenhum projeto cadastrado</p>
            </div>
          ) : (
            projects.map((project) => (
              <ProjectCard key={project.id} project={project} onRefresh={onRefresh} onEdit={setEditingProject} />
            ))
          )}
        </div>
      </CardContent>
      {editingProject && (
        <Dialog open={!!editingProject} onOpenChange={() => setEditingProject(null)}>
          <DialogContent data-testid="edit-project-dialog">
            <ProjectForm project={editingProject} onSuccess={() => { setEditingProject(null); onRefresh(); }} />
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}

function ProjectCard({ project, onRefresh, onEdit }) {
  const token = localStorage.getItem("token");

  const deleteProject = async () => {
    if (!window.confirm("Tem certeza que deseja excluir este projeto?")) return;
    try {
      await axios.delete(`${API}/projects/${project.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Projeto excluído com sucesso");
      onRefresh();
    } catch (error) {
      toast.error("Erro ao excluir projeto");
    }
  };

  return (
    <div className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-all bg-white" data-testid="project-card">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-semibold text-slate-800" data-testid="project-name">{project.name}</h3>
            <Badge variant={project.type === "pago" ? "default" : "secondary"} className="text-xs" data-testid="project-type-badge">
              {project.type}
            </Badge>
          </div>
          <p className="text-sm text-slate-600" data-testid="project-code">
            <span className="font-medium">Código:</span> {project.project_code}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => onEdit(project)}
            size="sm"
            variant="outline"
            data-testid="edit-project-button"
          >
            Editar
          </Button>
          <Button
            onClick={deleteProject}
            size="sm"
            variant="outline"
            className="text-red-600 hover:bg-red-50"
            data-testid="delete-project-button"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ProjectForm({ project, onSuccess }) {
  const [name, setName] = useState(project?.name || "");
  const [code, setCode] = useState(project?.project_code || "");
  const [type, setType] = useState(project?.type || "gratuito");
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (project) {
        await axios.put(`${API}/projects/${project.id}`, {
          name,
          project_code: code,
          type
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Projeto atualizado com sucesso!");
      } else {
        await axios.post(`${API}/projects`, {
          name,
          project_code: code,
          type
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Projeto criado com sucesso!");
      }
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao salvar projeto");
    }
    setLoading(false);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold text-slate-800">{project ? "Editar" : "Novo"} Projeto</DialogTitle>
        <DialogDescription className="text-slate-600">Preencha os dados do projeto</DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-slate-700 font-medium">Nome do Projeto</Label>
          <Input
            id="name"
            data-testid="project-name-input"
            placeholder="Bot Premium Telegram"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="code" className="text-slate-700 font-medium">Código do Projeto</Label>
          <Input
            id="code"
            data-testid="project-code-input"
            placeholder="P-BOT-001"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="type" className="text-slate-700 font-medium">Tipo</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger data-testid="project-type-select-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent data-testid="project-type-select-content">
              <SelectItem value="gratuito" data-testid="project-type-option-gratuito">Gratuito</SelectItem>
              <SelectItem value="pago" data-testid="project-type-option-pago">Pago</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="submit"
          data-testid="save-project-button"
          className="w-full bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white font-semibold"
          disabled={loading}
        >
          {loading ? "Salvando..." : (project ? "Atualizar" : "Criar") + " Projeto"}
        </Button>
      </form>
    </>
  );
}

function UsersTab({ users, onRefresh }) {
  const [showCreate, setShowCreate] = useState(false);

  return (
    <Card className="bg-white/80 backdrop-blur-sm" data-testid="users-tab-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-2xl font-bold text-slate-800">Usuários</CardTitle>
          <CardDescription className="text-slate-600">Gerencie os usuários do sistema</CardDescription>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white gap-2" data-testid="open-create-user-dialog">
              <Plus className="w-4 h-4" />
              Novo Usuário
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="create-user-dialog">
            <UserForm onSuccess={() => { setShowCreate(false); onRefresh(); }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {users.length === 0 ? (
            <div className="text-center py-12 text-slate-500" data-testid="no-users-message">
              <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>Nenhum usuário cadastrado</p>
            </div>
          ) : (
            users.map((user) => (
              <UserCard key={user.id} user={user} onRefresh={onRefresh} />
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function UserCard({ user, onRefresh }) {
  const token = localStorage.getItem("token");

  const deleteUser = async () => {
    if (!window.confirm("Tem certeza que deseja excluir este usuário?")) return;
    try {
      await axios.delete(`${API}/users/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Usuário excluído com sucesso");
      onRefresh();
    } catch (error) {
      toast.error("Erro ao excluir usuário");
    }
  };

  return (
    <div className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-all bg-white" data-testid="user-card">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-slate-800" data-testid="user-email">{user.email}</h3>
            <Badge
              className={
                user.access_level === "admin" 
                  ? "bg-slate-800 text-white" 
                  : user.access_level === "vip" 
                  ? "bg-gradient-to-r from-teal-600 to-blue-600 text-white border-0" 
                  : user.access_level === "empresarial"
                  ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0"
                  : "bg-slate-600 text-white"
              }
              data-testid="user-access-level-badge"
            >
              {user.access_level.toUpperCase()}
            </Badge>
          </div>
        </div>
        <Button
          onClick={deleteUser}
          size="sm"
          variant="outline"
          className="text-red-600 hover:bg-red-50"
          data-testid="delete-user-button"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

function UserForm({ onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessLevel, setAccessLevel] = useState("gratis");
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/users`, {
        email,
        password,
        access_level: accessLevel
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Usuário criado com sucesso!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao criar usuário");
    }
    setLoading(false);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold text-slate-800">Novo Usuário</DialogTitle>
        <DialogDescription className="text-slate-600">Preencha os dados do usuário</DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="user-email" className="text-slate-700 font-medium">Email</Label>
          <Input
            id="user-email"
            data-testid="user-email-input"
            type="email"
            placeholder="usuario@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="user-password" className="text-slate-700 font-medium">Senha</Label>
          <Input
            id="user-password"
            data-testid="user-password-input"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="access-level" className="text-slate-700 font-medium">Nível de Acesso</Label>
          <Select value={accessLevel} onValueChange={setAccessLevel}>
            <SelectTrigger data-testid="user-access-level-select-trigger">
              <SelectValue />
            </SelectTrigger>
            <SelectContent data-testid="user-access-level-select-content">
              <SelectItem value="gratis" data-testid="user-access-level-option-gratis">Grátis</SelectItem>
              <SelectItem value="vip" data-testid="user-access-level-option-vip">VIP</SelectItem>
              <SelectItem value="empresarial" data-testid="user-access-level-option-empresarial">Empresarial</SelectItem>
              <SelectItem value="admin" data-testid="user-access-level-option-admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="submit"
          data-testid="create-user-submit-button"
          className="w-full bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white font-semibold"
          disabled={loading}
        >
          {loading ? "Criando..." : "Criar Usuário"}
        </Button>
      </form>
    </>
  );
}

export default App;

import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useSearchParams } from 'react-router-dom';
import { getPendingRegistration, completeRegistration, getGlobalConfig } from './lib/api';
import { 
  Car, 
  User, 
  Phone, 
  BookOpen, 
  Clock, 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Calendar,
  CreditCard,
  Mail
} from 'lucide-react';
import { encryptData } from './utils/encryption';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Utils ---
const maskPhone = (v: string) => {
  v = v.replace(/\D/g, "");
  if (v.length > 11) v = v.slice(0, 11);
  if (v.length > 7) {
    v = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
  } else if (v.length > 2) {
    v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
  } else if (v.length > 0) {
    v = `(${v}`;
  }
  return v;
};

// --- Types ---
const COURSES = [
  { id: 1, nome: "ADS" },
  { id: 2, nome: "Gestão Empresarial" },
  { id: 3, nome: "Jogos Digitais" },
  { id: 4, nome: "Logística" },
  { id: 5, nome: "Produção Têxtil" },
  { id: 6, nome: "Segurança da Informação" },
  { id: 7, nome: "Têxtil e Moda" },
  { id: 8, nome: "Outros" }
];

interface UserData {
  nome: string;
  celular: string;
  telefone?: string;
  endereco: string;
  numero: string;
  bairro: string;
  cidadeIbge: number;
  cidadeNome?: string; // Para UI
  curso: number;
  periodo: number;
  semestre: number;
  veiculos: { placa: string; tipo: number; marca?: string; modelo?: string; cor?: string }[];
  qrToken?: string;
  cpf?: string;
  email?: string;
  dataNascimento?: string;
}

const CORES_PADRONIZADAS = ['Branco', 'Preto', 'Prata', 'Cinza', 'Vermelho', 'Azul', 'Marrom', 'Verde', 'Amarelo', 'Laranja', 'Dourado', 'Outra'];

function VehicleRow({ v, idx, onChange, onRemove, isFirst }: { v: any, idx: number, onChange: (v: any) => void, onRemove: () => void, isFirst: boolean }) {
  const [marcas, setMarcas] = useState<any[]>([]);
  const [modelos, setModelos] = useState<any[]>([]);
  const [loadingMarcas, setLoadingMarcas] = useState(false);
  const [loadingModelos, setLoadingModelos] = useState(false);

  const vehicleTypeStr = v.tipo === 1 ? 'motos' : (v.tipo === 2 ? 'carros' : '');

  useEffect(() => {
    if (!vehicleTypeStr) {
      setMarcas([]);
      return;
    }
    const fetchMarcas = async () => {
      setLoadingMarcas(true);
      try {
        const res = await fetch(`https://parallelum.com.br/fipe/api/v1/${vehicleTypeStr}/marcas`);
        const data = await res.json();
        setMarcas(data);
      } catch (e) { console.error(e); }
      setLoadingMarcas(false);
    };
    fetchMarcas();
  }, [vehicleTypeStr]);

  useEffect(() => {
    if (!v.marca || !vehicleTypeStr || marcas.length === 0) {
      setModelos([]);
      return;
    }
    const marcaEncontrada = marcas.find(m => m.nome === v.marca);
    if (!marcaEncontrada) return;

    const fetchModelos = async () => {
      setLoadingModelos(true);
      try {
        const res = await fetch(`https://parallelum.com.br/fipe/api/v1/${vehicleTypeStr}/marcas/${marcaEncontrada.codigo}/modelos`);
        const data = await res.json();
        setModelos(data.modelos);
      } catch (e) { console.error(e); }
      setLoadingModelos(false);
    };
    fetchModelos();
  }, [v.marca, vehicleTypeStr, marcas]);

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
      <div className="flex justify-between items-center mb-4">
        <span className="text-xs font-bold text-gray-400">VEÍCULO {idx + 1}</span>
        {!isFirst && (
          <button onClick={onRemove} className="text-red-500 text-xs font-bold">
            REMOVER
          </button>
        )}
      </div>
      
      <div className="flex gap-4 mb-4">
        <button 
          onClick={() => {
            if (isFirst) return;
            onChange({ ...v, tipo: 2, marca: '', modelo: '', cor: '' });
          }}
          disabled={isFirst}
          className={cn(
            "flex-1 py-2 rounded-lg border-2 flex flex-col items-center gap-1 transition-all",
            v.tipo === 2 ? "border-blue-600 bg-blue-50 text-blue-600" : "border-gray-50 text-gray-300",
            isFirst && "opacity-80 cursor-not-allowed"
          )}
        >
          <Car className="w-5 h-5" />
          <span className="text-[10px] font-bold">Carro</span>
        </button>
        <button 
          onClick={() => {
            if (isFirst) return;
            onChange({ ...v, tipo: 1, marca: '', modelo: '', cor: '' });
          }}
          disabled={isFirst}
          className={cn(
            "flex-1 py-2 rounded-lg border-2 flex flex-col items-center gap-1 transition-all",
            v.tipo === 1 ? "border-blue-600 bg-blue-50 text-blue-600" : "border-gray-50 text-gray-300",
            isFirst && "opacity-80 cursor-not-allowed"
          )}
        >
          <BikeIcon className="w-5 h-5" />
          <span className="text-[10px] font-bold">Moto</span>
        </button>
        <button 
          onClick={() => {
            if (isFirst) return;
            onChange({ ...v, tipo: 3, marca: '', modelo: '', cor: '' });
          }}
          disabled={isFirst}
          className={cn(
            "flex-1 py-2 rounded-lg border-2 flex flex-col items-center gap-1 transition-all",
            v.tipo === 3 ? "border-blue-600 bg-blue-50 text-blue-600" : "border-gray-50 text-gray-300",
            isFirst && "opacity-80 cursor-not-allowed"
          )}
        >
          <BikeIcon className="w-5 h-5" />
          <span className="text-[10px] font-bold">Bike</span>
        </button>
      </div>

      {isFirst ? (
        <div className="flex items-center justify-between w-full h-12 bg-gray-200 rounded-xl px-4 mb-4">
          <span className="font-black text-gray-900 tracking-widest text-lg">{v.placa}</span>
          <span className="text-[10px] text-gray-500 font-semibold uppercase">Pré-cadastrado</span>
        </div>
      ) : (
        <input 
          type="text" 
          placeholder={v.tipo === 3 ? "IDENTIFICADOR (Opcional)" : "PLACA"}
          maxLength={7}
          value={v.placa}
          onChange={(e) => onChange({ ...v, placa: e.target.value.toUpperCase() })}
          className="w-full h-12 bg-gray-100 rounded-xl px-4 text-center font-black text-gray-900 tracking-widest outline-none border border-transparent focus:border-blue-500 transition-all mb-4"
        />
      )}

      {v.tipo !== 3 && (
        <div className="space-y-3 pt-2 border-t border-gray-100">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
              Marca {loadingMarcas && <Loader2 className="w-3 h-3 inline animate-spin" />}
            </label>
            <select 
              value={v.marca || ''} 
              onChange={(e) => onChange({ ...v, marca: e.target.value, modelo: '' })}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm text-gray-700 outline-none focus:border-blue-500 transition-colors"
            >
              <option value="">Selecione...</option>
              {marcas.map(m => <option key={m.codigo} value={m.nome}>{m.nome}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                Modelo {loadingModelos && <Loader2 className="w-3 h-3 inline animate-spin" />}
              </label>
              <select 
                value={v.modelo || ''} 
                onChange={(e) => onChange({ ...v, modelo: e.target.value })}
                disabled={!v.marca}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm text-gray-700 outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
              >
                <option value="">Selecione...</option>
                {modelos.map(m => <option key={m.codigo} value={m.nome}>{m.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Cor</label>
              <select 
                value={v.cor || ''} 
                onChange={(e) => onChange({ ...v, cor: e.target.value })}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm text-gray-700 outline-none focus:border-blue-500 transition-colors"
              >
                <option value="">Selecione...</option>
                {CORES_PADRONIZADAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- App Component ---
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RegistrationFlow />} />
      </Routes>
    </BrowserRouter>
  );
}

function RegistrationFlow() {
  const [searchParams] = useSearchParams();
  
  const [step, setStep] = useState(0); // 0: Login, 1: Welcome, 2: Parking Info, 3: Personal, 4: Vehicle, 5: Review, 6: Success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [token, setToken] = useState(searchParams.get('t')?.toUpperCase() || '');
  const [placaLogin, setPlacaLogin] = useState('');
  
  const [userData, setUserData] = useState<UserData>({
    nome: '',
    celular: '',
    telefone: '',
    endereco: '',
    numero: '',
    bairro: '',
    cidadeIbge: 0,
    cidadeNome: '',
    curso: 1,
    periodo: 1,
    semestre: 1,
    veiculos: [{ placa: '', tipo: 2 }],
    cpf: '',
    email: '',
    dataNascimento: '',
  });

  const [createdMensalista, setCreatedMensalista] = useState<any>(null);
  const [globalConfig, setGlobalConfig] = useState<{ nome: string; endereco: string; horario: string } | null>(null);

  // --- IBGE City Search ---
  const [citySearch, setCitySearch] = useState('');
  const [cityResults, setCityResults] = useState<any[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);

  const handleCitySearch = async (val: string) => {
    setCitySearch(val);
    if (userData.cidadeNome && val !== userData.cidadeNome) {
      setUserData(prev => ({ ...prev, cidadeIbge: 0, cidadeNome: '' }));
    }
    if (val.length < 3) {
      setCityResults([]);
      return;
    }
    setSearchingCity(true);
    try {
      const response = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/municipios`);
      const data = await response.json();
      const filtered = data
        .filter((c: any) => c.nome.toLowerCase().includes(val.toLowerCase()))
        .slice(0, 8); 
      setCityResults(filtered);
    } catch (err) {
      console.error("City search error:", err);
    } finally {
      setSearchingCity(false);
    }
  };

  const selectCity = (city: any) => {
    setUserData(prev => ({ 
      ...prev, 
      cidadeIbge: Number(city.id), 
      cidadeNome: city.nome,
      bairro: prev.bairro // Mantém o bairro
    }));
    setCitySearch(city.nome);
    setCityResults([]);
  };


  // Validate Token and Plate
  const handleValidate = async () => {
    if (!token || !placaLogin) return;
    setLoading(true);
    setError(null);
    try {
      // Try production first, then demo
      let reg = await getPendingRegistration(token, false);
      let isDemo = false;
      
      if (!reg) {
        reg = await getPendingRegistration(token, true);
        isDemo = true;
      }

      if (!reg) {
        setError('Token não encontrado.');
      } else if (reg.concluido) {
        setError('Este link já foi utilizado para um cadastro.');
      } else if (reg.placa.toUpperCase() !== placaLogin.toUpperCase()) {
        setError('Placa não confere com o ticket.');
      } else {
        localStorage.setItem('aa_is_demo', isDemo ? 'true' : 'false');
        // Pre-fill first vehicle
        setUserData(prev => ({
          ...prev,
          veiculos: [{ placa: reg!.placa, tipo: reg!.veiculoTipo }]
        }));
        // Fetch global config for parking info
        const isD = isDemo;
        getGlobalConfig(isD).then(cfg => setGlobalConfig(cfg));
        setStep(1);
      }
    } catch (e) {
      setError('Erro ao validar token. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      const isDemo = localStorage.getItem('aa_is_demo') === 'true';
      const qrToken = Math.random().toString(36).substring(2, 12).toUpperCase();
      
      const payload = { ...userData, qrToken };
      if (payload.cpf) {
        payload.cpf = encryptData(payload.cpf);
      }
      if (payload.dataNascimento) {
        payload.dataNascimento = encryptData(payload.dataNascimento);
      }
      
      const val = await completeRegistration(token, payload, isDemo);
      setCreatedMensalista(val);
      setStep(6);
    } catch (e) {
      setError('Erro ao salvar cadastro. Contate o administrador.');
    } finally {
      setLoading(false);
    }
  };

  // --- Screens ---

  if (step === 0) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] flex flex-col items-center justify-center p-6 sm:p-4">
        <div className="w-full max-width-[400px] bg-white rounded-3xl p-8 shadow-ios">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
              <Car className="text-white w-10 h-10" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Auto Atendimento</h1>
            <p className="text-gray-500 text-sm mt-1">Insira os dados do seu ticket</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase ml-1 mb-1">Token de Acesso</label>
              <input 
                type="text" 
                value={token} 
                onChange={(e) => setToken(e.target.value.toUpperCase())}
                placeholder="Ex: K9X2P4"
                className="w-full h-12 bg-gray-100 rounded-xl px-4 text-lg font-mono text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase ml-1 mb-1">Placa do Veículo (do ticket)</label>
              <input 
                type="text" 
                value={placaLogin} 
                onChange={(e) => setPlacaLogin(e.target.value.toUpperCase())}
                placeholder="Ex: ABC1D23"
                className="w-full h-12 bg-gray-100 rounded-xl px-4 text-lg font-mono text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
            
            {error && (
              <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            <button 
              onClick={handleValidate}
              disabled={loading || !token || placaLogin.length < 7}
              className="w-full h-14 bg-blue-600 text-white font-bold rounded-2xl flex items-center justify-center active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
            >
              {loading ? <Loader2 className="animate-spin" /> : "ACESSAR FORMULÁRIO"}
            </button>
          </div>
          
          <p className="text-center text-[10px] text-gray-400 mt-8 uppercase tracking-widest">ParaFatec v1.6 Core</p>
        </div>
      </div>
    );
  }

  // Common Header/Layout for subsequent steps
  return (
    <div className="app-shell flex flex-col h-screen bg-[#F2F2F7] max-w-[420px] mx-auto overflow-hidden">
      {/* Step Indicator */}
      {step < 6 && (
        <div className="w-full h-1 bg-gray-200 mt-0">
          <div 
            className="h-full bg-blue-600 transition-all duration-500" 
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>
      )}

      <header className="px-4 py-3 h-14 flex items-center justify-between bg-[#F2F2F7]/80 backdrop-blur-md sticky top-0 z-20">
        {step > 1 && step < 6 ? (
          <button onClick={() => setStep(step - 1)} className="flex items-center text-blue-600 font-medium">
            <ChevronLeft className="w-5 h-5" />
            <span>Voltar</span>
          </button>
        ) : <div />}
        <span className="font-semibold text-sm text-gray-500">
          {step < 6 ? `Passo ${step} de 5` : "Concluído"}
        </span>
        <div className="w-10" />
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-24">
        {step === 1 && (
          <div className="flex flex-col h-full justify-center items-center text-center animate-spring-up">
            <div className="mb-6 text-blue-600">
              <CheckCircle2 className="w-16 h-16" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Acesso Validado!</h1>
            <p className="text-gray-500 text-lg">Vamos começar o seu cadastro de mensalista. Leva menos de 2 minutos.</p>
            <button onClick={() => setStep(2)} className="mt-12 w-full h-14 bg-blue-600 text-white font-bold rounded-2xl">
              VAMOS LÁ
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 pt-4 animate-fade-in">
            <h1 className="text-2xl font-bold text-gray-900">Confirmação</h1>
            <p className="text-gray-500">Certifique-se de que este é o estacionamento onde você deseja se cadastrar.</p>
            
            <div className="bg-white rounded-2xl p-4 space-y-4 shadow-sm">
              {globalConfig ? (
                <>
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Nome</span>
                    <span className="font-semibold text-gray-900 text-right">{globalConfig.nome}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400">Localização</span>
                    <span className="font-semibold text-gray-900 text-right">{globalConfig.endereco}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Horário</span>
                    <span className="font-semibold text-gray-900 text-right whitespace-pre-line">{globalConfig.horario}</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center gap-2 py-4 text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Carregando informações...</span>
                </div>
              )}
            </div>
            
            <button onClick={() => setStep(3)} className="w-full h-14 bg-blue-600 text-white font-bold rounded-2xl">
              CONFIRMAR E PROSSEGUIR
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 pt-4 animate-fade-in">
            <h1 className="text-2xl font-bold text-gray-900">Seus Dados</h1>
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <User className="text-blue-600 w-5 h-5 shrink-0" />
                  <input 
                    type="text" 
                    placeholder="Nome Completo"
                    value={userData.nome}
                    onChange={(e) => setUserData({...userData, nome: e.target.value})}
                    className="w-full outline-none text-gray-800"
                  />
                </div>
                <div className="h-[1px] bg-gray-100 ml-8" />
                <div className="flex items-center gap-3">
                  <Phone className="text-blue-600 w-5 h-5 shrink-0" />
                  <input 
                    type="tel" 
                    placeholder="WhatsApp (com DDD)"
                    value={userData.celular}
                    onChange={(e) => setUserData({...userData, celular: maskPhone(e.target.value)})}
                    className="w-full outline-none text-gray-900"
                  />
                </div>
                <div className="h-[1px] bg-gray-100 ml-8" />
                <div className="flex items-center gap-3">
                  <CreditCard className="text-blue-600 w-5 h-5 shrink-0" />
                  <input 
                    type="text" 
                    placeholder="CPF (Opcional)"
                    value={userData.cpf}
                    onChange={(e) => setUserData({...userData, cpf: e.target.value})}
                    className="w-full outline-none text-gray-900"
                  />
                </div>
                <div className="h-[1px] bg-gray-100 ml-8" />
                <div className="flex items-center gap-3">
                  <Mail className="text-blue-600 w-5 h-5 shrink-0" />
                  <input 
                    type="email" 
                    placeholder="E-mail (Opcional, para contato)"
                    value={userData.email}
                    onChange={(e) => setUserData({...userData, email: e.target.value})}
                    className="w-full outline-none text-gray-900"
                  />
                </div>
                <div className="h-[1px] bg-gray-100 ml-8" />
                <div className="flex items-center gap-3">
                  <Calendar className="text-blue-600 w-5 h-5 shrink-0" />
                  <input 
                    type="text" 
                    placeholder="Data de Nascimento (Opcional)"
                    value={userData.dataNascimento}
                    onChange={(e) => setUserData({...userData, dataNascimento: e.target.value})}
                    className="w-full outline-none text-gray-900"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <BookOpen className="text-blue-600 w-5 h-5 shrink-0" />
                  <select 
                    value={userData.curso}
                    onChange={(e) => setUserData({...userData, curso: parseInt(e.target.value)})}
                    className="w-full outline-none text-gray-800 bg-transparent"
                  >
                    {COURSES.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <div className="h-[1px] bg-gray-100 ml-8" />
                <div className="flex items-center gap-3">
                  <Clock className="text-blue-600 w-5 h-5 shrink-0" />
                  <div className="flex gap-2 w-full">
                    {[1, 3].map((p) => (
                      <button 
                        key={p}
                        onClick={() => setUserData({...userData, periodo: p})}
                        className={cn(
                          "flex-1 h-10 rounded-xl text-xs font-bold transition-all",
                          userData.periodo === p ? "bg-blue-600 text-white shadow-lg" : "bg-gray-100 text-gray-400"
                        )}
                      >
                        {p === 1 ? "DIURNO" : "NOTURNO"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-[1px] bg-gray-100 ml-8" />
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-blue-600 font-bold w-5 text-center">½</span>
                    <span className="text-sm font-semibold text-gray-500">Semestre Atual</span>
                  </div>
                  <div className="flex flex-wrap gap-2 ml-8">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => (
                      <button
                        key={s}
                        onClick={() => setUserData({...userData, semestre: s})}
                        className={cn(
                          "w-8 h-8 rounded-lg text-xs font-bold transition-all border",
                          userData.semestre === s ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-400 border-gray-100"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Endereço e Cidade */}
              <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
                <div className="flex flex-col gap-2 relative">
                  <div className={cn(
                    "flex items-center gap-3 p-2 rounded-xl transition-all",
                    userData.cidadeIbge ? "bg-green-50 border border-green-100" : "bg-gray-50 border border-transparent"
                  )}>
                    <MapPinIcon className={cn("w-5 h-5 shrink-0", userData.cidadeIbge ? "text-green-600" : "text-blue-600")} />
                    <input 
                      type="text" 
                      placeholder="Buscar sua cidade..."
                      value={citySearch}
                      onChange={(e) => handleCitySearch(e.target.value)}
                      className="w-full bg-transparent outline-none text-gray-800"
                    />
                    {userData.cidadeIbge > 0 && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                  </div>
                  
                  {cityResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-30 bg-white shadow-xl rounded-2xl border border-gray-100 mt-1 max-h-48 overflow-y-auto">
                      {cityResults.map(city => (
                        <button 
                          key={city.id}
                          onClick={() => selectCity(city)}
                          className="w-full text-left p-3 hover:bg-blue-50 border-b border-gray-50 last:border-0 flex justify-between items-center"
                        >
                          <span className="text-sm font-bold text-gray-900">{city.nome}</span>
                          <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded uppercase">{city.microrregiao.mesorregiao.UF.sigla}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchingCity && <span className="text-[10px] text-gray-400 ml-8 italic flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Buscando cidades...</span>}
                </div>

                <div className="flex gap-3">
                  <div className="flex-1 flex items-center gap-3">
                    <HomeIcon className="text-blue-600 w-5 h-5 shrink-0" />
                    <input 
                      type="text" 
                      placeholder="Rua / Av"
                      value={userData.endereco}
                      onChange={(e) => setUserData({...userData, endereco: e.target.value})}
                      className="w-full outline-none text-gray-900 border-b border-gray-100 pb-1 focus:border-blue-500 transition-colors"
                    />
                  </div>
                  <div className="w-20">
                    <input 
                      type="text" 
                      placeholder="Nº"
                      value={userData.numero}
                      onChange={(e) => setUserData({...userData, numero: e.target.value})}
                      className="w-full outline-none text-gray-900 border-b border-gray-100 pb-1 text-center focus:border-blue-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 ml-8">
                  <input 
                    type="text" 
                    placeholder="Bairro"
                    value={userData.bairro}
                    onChange={(e) => setUserData({...userData, bairro: e.target.value})}
                    className="w-full outline-none text-gray-900 border-b border-gray-100 pb-1 focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            </div>
            
            <button 
              onClick={() => setStep(4)} 
              disabled={!userData.nome || !userData.celular || !userData.endereco || !userData.cidadeIbge}
              className="w-full h-14 bg-blue-600 text-white font-bold rounded-2xl disabled:opacity-50"
            >
              PRÓXIMO
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 pt-4 animate-fade-in">
            <h1 className="text-2xl font-bold text-gray-900">Seu Veículo</h1>
            <p className="text-gray-500 text-sm">Confirme o veículo principal e adicione outros se necessário.</p>
            
            <div className="space-y-4">
              {userData.veiculos.map((v, idx) => (
                <VehicleRow 
                  key={idx} 
                  v={v} 
                  idx={idx} 
                  isFirst={idx === 0}
                  onChange={(newV) => {
                    const newVeiculos = [...userData.veiculos];
                    newVeiculos[idx] = newV;
                    setUserData({ ...userData, veiculos: newVeiculos });
                  }}
                  onRemove={() => {
                    const newVeiculos = [...userData.veiculos];
                    newVeiculos.splice(idx, 1);
                    setUserData({ ...userData, veiculos: newVeiculos });
                  }}
                />
              ))}

              {userData.veiculos.length < 3 && (
                <button 
                  onClick={() => setUserData({...userData, veiculos: [...userData.veiculos, { placa: '', tipo: 2 }] })}
                  className="w-full py-4 border-2 border-dashed border-gray-300 rounded-2xl text-gray-400 font-bold text-sm hover:border-blue-300 hover:text-blue-500 transition-all"
                >
                  + ADICIONAR OUTRO VEÍCULO
                </button>
              )}
            </div>
            
            <button 
              onClick={() => setStep(5)} 
              disabled={userData.veiculos.some(v => v.tipo !== 3 && v.placa.length < 7)}
              className="w-full h-14 bg-blue-600 text-white font-bold rounded-2xl disabled:opacity-50"
            >
              REVISAR DADOS
            </button>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-6 pt-4 animate-fade-in">
            <h1 className="text-2xl font-bold text-gray-900">Revisão</h1>
            <p className="text-gray-500">Confira se tudo está correto antes de finalizar.</p>
            
            <div className="bg-white rounded-3xl p-6 shadow-ios relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-10">
                  <User className="w-24 h-24" />
               </div>
               
               <div className="space-y-4 relative z-10">
                  <div>
                    <span className="text-[10px] uppercase text-gray-400 font-bold block mb-1">MENSALISTA</span>
                    <span className="text-xl font-bold block text-gray-900">{userData.nome}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] uppercase text-gray-400 font-bold block">CURSO</span>
                      <span className="font-semibold text-gray-700">
                        {COURSES.find(c => c.id === userData.curso)?.nome || "Outros"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-gray-400 font-bold block">PERÍODO</span>
                      <span className="font-semibold text-gray-700">
                        {userData.periodo === 1 ? "Diurno" : "Noturno"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <span className="text-[10px] uppercase text-gray-400 font-bold block">ENDEREÇO</span>
                      <span className="font-semibold text-gray-900 line-clamp-1">
                        {userData.endereco}, {userData.numero}
                      </span>
                      <span className="text-xs text-gray-500 block">
                        {userData.bairro} — {userData.cidadeNome}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dashed border-gray-200 space-y-3">
                    <span className="text-[10px] uppercase text-gray-400 font-bold block">VEÍCULOS CADASTRADOS</span>
                    {userData.veiculos.map((v, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-gray-50 p-2 rounded-xl">
                        <span className="text-lg font-black tracking-widest text-gray-900">{v.placa}</span>
                        <div className="text-gray-400">
                          {v.tipo === 3 ? <BikeIcon className="w-5 h-5 text-blue-500" /> : v.tipo === 1 ? <BikeIcon className="w-5 h-5" /> : <Car className="w-5 h-5" />}
                        </div>
                      </div>
                    ))}
                  </div>
               </div>
            </div>

            <p className="text-[11px] text-gray-400 text-center px-4">
              Ao clicar em finalizar, seu cadastro será registrado. O pagamento deverá ser quitado no primeiro acesso ao estacionamento.
            </p>
            
            <button 
              onClick={handleComplete} 
              disabled={loading}
              className="w-full h-16 bg-blue-600 text-white font-bold rounded-2xl flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <>FINALIZAR CADASTRO <ChevronRight className="w-5 h-5" /></>}
            </button>
          </div>
        )}

        {step === 6 && (
          <div className="flex flex-col h-full items-center justify-center text-center animate-spring-up overflow-visible">
            <div className="relative mb-8">
               <div className="absolute -inset-4 bg-green-500/10 rounded-full animate-ping" />
               <CheckCircle2 className="w-20 h-20 text-green-500 relative z-10" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Tudo Pronto!</h1>
            <p className="text-gray-500 mb-8 px-4 text-sm">Seu cadastro foi realizado. Agora você já pode acessar o seu <b>cartão de estacionamento virtual</b>.</p>
            
            <a 
              href={`https://api.empresa-cliente.com/status/${createdMensalista?.qrToken}`} 
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-16 bg-blue-600 text-white font-bold rounded-2xl shadow-lg flex items-center justify-center gap-3 active:scale-95 transition-all text-lg mb-6"
            >
              ABRIR CARTÃO VIRTUAL <ChevronRight className="w-6 h-6" />
            </a>
            
            <div className="bg-white rounded-3xl p-6 text-left space-y-4 shadow-sm">
                <p className="text-xs text-gray-500 leading-relaxed font-medium">
                  Você também pode <b>baixar o cartão virtual</b> no seu smartphone após clicar no botão acima:
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[10px] font-bold text-blue-600">iOS</span>
                    </div>
                    <p className="text-[11px] text-gray-500">Toque em <b>Compartilhar</b> <span className="inline-block translate-y-0.5">📥</span> na barra inferior do navegador e selecione <b>Adicionar à Tela de Início</b>.</p>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[10px] font-bold text-blue-600">AND</span>
                    </div>
                    <p className="text-[11px] text-gray-500">Toque nos <b>três pontos</b> <span className="inline-block translate-y-0.5">⋮</span> e selecione <b>Instalar aplicativo</b> ou <b>Instalar atalho</b>.</p>
                  </div>
                </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function BikeIcon({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <circle cx="5.5" cy="17.5" r="3.5" />
      <circle cx="18.5" cy="17.5" r="3.5" />
      <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-2-3 3-3 2 3h2" />
    </svg>
  );
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

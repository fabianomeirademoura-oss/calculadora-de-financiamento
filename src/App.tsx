/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import { Simulation } from './types';
import { createSimulation, formatCurrency } from './utils/finance';
import { generateSimulationPDF } from './utils/pdfGenerator';
import FinanceForm from './components/FinanceForm';
import InstallmentTable from './components/InstallmentTable';
import SimulationHistory from './components/SimulationHistory';
import ScenarioComparer from './components/ScenarioComparer';
import {
  auth,
  db,
  loginWithGoogle,
  logOut,
  handleFirestoreError,
  OperationType
} from './firebase';
import { User, onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import {
  Calculator,
  History,
  Layers,
  HelpCircle,
  FileDown,
  Info,
  BadgeAlert,
  ArrowRight,
  TrendingDown,
  Coins,
  DollarSign,
  MessageSquare,
  Send,
  X,
  Bot,
  Sparkles,
  Loader2,
  LogIn,
  LogOut,
  CheckCircle2,
  Lock
} from 'lucide-react';

export default function App() {
  const [history, setHistory] = useState<Simulation[]>([]);
  const [activeSimulation, setActiveSimulation] = useState<Simulation | null>(null);
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState<'simulador' | 'comparador' | 'ajuda'>('simulador');
  
  // Auth and Chat States
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{role: 'user' | 'model', parts: Array<{text: string}>}>>([]);
  const [chatInputMessage, setChatInputMessage] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Monitor Auth and Load/Sync Data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Create/Update User Profile in Firestore
        try {
          await setDoc(doc(db, 'users', currentUser.uid), {
            userId: currentUser.uid,
            displayName: currentUser.displayName || 'Vendedor',
            email: currentUser.email || '',
            photoURL: currentUser.photoURL || '',
            createdAt: new Date().toISOString()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}`);
        }

        // Fetch user's simulations from Firestore
        try {
          const q = query(
            collection(db, 'simulations'),
            where('userId', '==', currentUser.uid)
          );
          const querySnapshot = await getDocs(q);
          const fetched: Simulation[] = [];
          
          querySnapshot.forEach((docSnap) => {
            fetched.push(docSnap.data() as Simulation);
          });
          
          // Sort by creation date descending
          fetched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          
          if (fetched.length > 0) {
            setHistory(fetched);
            setActiveSimulation(fetched[0]);
          } else {
            // Sync local state if present
            const saved = localStorage.getItem('fin_calc_history');
            if (saved) {
              const parsed = JSON.parse(saved) as Simulation[];
              if (parsed.length > 0) {
                for (const sim of parsed) {
                  try {
                    await setDoc(doc(db, 'simulations', sim.id), {
                      ...sim,
                      userId: currentUser.uid
                    });
                  } catch (e) {
                    console.error("Erro ao sincronizar simulação:", e);
                  }
                }
                setHistory(parsed);
                setActiveSimulation(parsed[0]);
              }
            } else {
              initDefaultSimulation();
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'simulations');
        }
      } else {
        // Fallback to localStorage when logged out
        const saved = localStorage.getItem('fin_calc_history');
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as Simulation[];
            setHistory(parsed);
            if (parsed.length > 0) {
              setActiveSimulation(parsed[0]);
            }
          } catch (e) {
            console.error('Falha ao ler histórico local:', e);
          }
        } else {
          initDefaultSimulation();
        }
      }
      setLoadingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  const initDefaultSimulation = () => {
    const defaultSim = createSimulation(
      'Exemplo de Simulação',
      120000,
      24000,
      1.15,
      'monthly',
      60,
      'Simulação modelo para treinamento e teste'
    );
    setHistory([defaultSim]);
    setActiveSimulation(defaultSim);
  };

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatOpen]);

  // Save local history for guest mode reference
  const saveHistory = (newHistory: Simulation[]) => {
    setHistory(newHistory);
    localStorage.setItem('fin_calc_history', JSON.stringify(newHistory));
  };

  const handleCalculateRealTime = (simulation: Simulation) => {
    setActiveSimulation(simulation);
  };

  const handleSaveSimulation = async (simulation: Simulation) => {
    const finalized = {
      ...simulation,
      createdAt: new Date().toISOString()
    };

    if (user) {
      try {
        await setDoc(doc(db, 'simulations', finalized.id), {
          ...finalized,
          userId: user.uid
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `simulations/${finalized.id}`);
      }
    }

    const updated = [finalized, ...history];
    saveHistory(updated);
    
    if (selectedCompareIds.length < 3) {
      setSelectedCompareIds((prev) => [...prev, finalized.id]);
    }
  };

  const handleDeleteSimulation = async (id: string) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'simulations', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `simulations/${id}`);
      }
    }

    const updated = history.filter((sim) => sim.id !== id);
    saveHistory(updated);
    setSelectedCompareIds((prev) => prev.filter((cid) => cid !== id));
    
    if (activeSimulation?.id === id) {
      setActiveSimulation(updated[0] || null);
    }
  };

  const handleClearAllHistory = async () => {
    if (confirm('Tem certeza de que deseja limpar todo o histórico de simulações salvas?')) {
      if (user) {
        for (const sim of history) {
          try {
            await deleteDoc(doc(db, 'simulations', sim.id));
          } catch (e) {
            console.error('Falha ao excluir do servidor:', e);
          }
        }
      }
      saveHistory([]);
      setSelectedCompareIds([]);
      setActiveSimulation(null);
    }
  };

  const handleSelectActive = (simulation: Simulation) => {
    setActiveSimulation(simulation);
    setCurrentTab('simulador');
    document.getElementById('financial-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleCompare = (id: string) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((cid) => cid !== id);
      } else {
        if (prev.length >= 3) {
          alert('Você pode comparar no máximo 3 simulações simultaneamente.');
          return prev;
        }
        return [...prev, id];
      }
    });
  };

  const handleClearCompare = () => {
    setSelectedCompareIds([]);
  };

  const handleSendChatMessage = async (msgText: string) => {
    if (!msgText.trim()) return;

    const newUserMessage: {role: 'user' | 'model'; parts: Array<{text: string}>} = {
      role: 'user',
      parts: [{ text: msgText }]
    };

    setChatMessages((prev) => [...prev, newUserMessage]);
    setChatInputMessage('');
    setIsAiLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: [...chatMessages, newUserMessage],
          activeSimulation,
          history
        })
      });

      if (!response.ok) {
        throw new Error('Falha ao receber resposta.');
      }

      const data = await response.json();
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'model',
          parts: [{ text: data.reply }]
        }
      ]);
    } catch (e) {
      console.error(e);
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'model',
          parts: [{ text: `Erro: Não foi possível obter resposta do consultor de simulações. Verifique o servidor backend e sua chave do Gemini API.` }]
        }
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Filter selected simulations for comparison view
  const comparisonSimulations = history.filter((sim) =>
    selectedCompareIds.includes(sim.id)
  );

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-xs text-slate-500 font-bold tracking-wider uppercase">
            Carregando console de vendas...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
        {/* Soft radial background decoration */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/40 via-transparent to-transparent pointer-events-none" />
        
        <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl shadow-xl shadow-slate-100 p-8 sm:p-10 relative overflow-hidden flex flex-col items-center text-center">
          {/* Top subtle bar */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-500 to-indigo-600" />
          
          {/* Custom Lock / Shield Icon */}
          <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mt-2 mb-6 shadow-xs">
            <Lock className="w-6 h-6 animate-pulse" />
          </div>

          <h2 className="text-xl font-black text-slate-800 tracking-tight leading-snug mb-1">
            Calculadora de Financiamento
          </h2>
          <p className="text-[10px] p-1 px-2.5 bg-slate-100 text-slate-500 rounded-full font-bold tracking-wider uppercase mb-5">
            Bento Grid Sales Console
          </p>

          <p className="text-xs text-slate-500 leading-relaxed max-w-[280px] sm:max-w-xs mb-8">
            Para acessar cálculos detalhados da Tabela SAC e Price, salvar seu histórico e interagir com o Consultor de IA, conecte sua conta Google primeiro.
          </p>

          <button
            onClick={() => loginWithGoogle()}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-105 transition-all cursor-pointer hover:shadow-indigo-150 hover:-translate-y-0.5"
          >
            <LogIn className="w-4 h-4" />
            Conectar conta Google
          </button>

          <p className="text-[10px] text-slate-400 font-semibold leading-relaxed mt-7">
            Acesso exclusivo para corretores e assessores autorizados.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans border-t-4 border-indigo-600">
      {/* HEADER BAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-100">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight tracking-tight">
                Calculadora de Financiamento
              </h1>
              <p className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">
                Bento Grid Sales Console
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar and Google Authentication */}
          <div className="flex items-center gap-6 text-xs font-semibold">
            <div className="hidden lg:flex items-center gap-6 text-slate-500 py-1">
              <div className="flex items-center gap-2 border-r border-slate-200 pr-5">
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                <span>Simulações salvas: <b className="text-slate-900 font-bold">{history.length}</b></span>
              </div>
              <div className="flex items-center gap-2 border-r border-slate-200 pr-5">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                <span>Comparando: <b className="text-slate-900 font-bold">{selectedCompareIds.length}/3</b></span>
              </div>
            </div>

            {/* Google Authentication Control */}
            <div className="flex items-center gap-3">
              {user ? (
                <div className="flex items-center gap-2.5 bg-slate-50 p-1.5 pl-3 rounded-full border border-slate-150">
                  <span className="text-[11px] font-bold text-slate-700 hidden sm:inline-block max-w-[100px] truncate">
                    {user.displayName?.split(' ')[0]}
                  </span>
                  <img
                    src={user.photoURL || `https://www.gravatar.com/avatar?d=mp`}
                    alt={user.displayName || 'Vendedor'}
                    className="w-6.5 h-6.5 rounded-full border border-indigo-500 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    onClick={() => logOut()}
                    title="Sair da Conta"
                    className="p-1 text-slate-400 hover:text-red-500 rounded-full transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => loginWithGoogle()}
                  className="flex items-center gap-2 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-full text-xs font-black shadow-md shadow-indigo-150/50 transition-all cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Conectar conta Google
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* DASH NAVIGATION TAB LINKS */}
      <div className="bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex">
          <button
            id="nav-simulador"
            className={`py-4 px-6 text-sm font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${
              currentTab === 'simulador'
                ? 'border-indigo-600 text-indigo-600 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
            }`}
            onClick={() => setCurrentTab('simulador')}
          >
            <Calculator className="w-4 h-4" />
            Simulador Principal
          </button>

          <button
            id="nav-comparador"
            className={`py-4 px-6 text-sm font-bold border-b-2 flex items-center gap-2 transition-all relative cursor-pointer ${
              currentTab === 'comparador'
                ? 'border-indigo-600 text-indigo-600 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
            }`}
            onClick={() => setCurrentTab('comparador')}
          >
            <Layers className="w-4 h-4" />
            Comparações Side-by-Side
            {selectedCompareIds.length > 0 && (
              <span className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-black text-white">
                {selectedCompareIds.length}
              </span>
            )}
          </button>

          <button
            id="nav-ajuda"
            className={`py-4 px-6 text-sm font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${
              currentTab === 'ajuda'
                ? 'border-indigo-600 text-indigo-600 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
            }`}
            onClick={() => setCurrentTab('ajuda')}
          >
            <HelpCircle className="w-4 h-4" />
            Manual & Guia de Vendas (SAC vs Price)
          </button>
        </div>
      </div>

      {/* MAIN VIEW CONTENT CONTAINER */}
      <main className="flex-1 py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {currentTab === 'simulador' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT SIDEBAR: Inputs */}
            <div className="lg:col-span-5 space-y-6">
              <FinanceForm
                onCalculate={handleCalculateRealTime}
                onSave={handleSaveSimulation}
                activeSimulation={activeSimulation}
              />
              
              <SimulationHistory
                history={history}
                selectedCompareIds={selectedCompareIds}
                onToggleCompare={handleToggleCompare}
                onSelectActive={handleSelectActive}
                onDelete={handleDeleteSimulation}
                onClearAll={handleClearAllHistory}
              />
            </div>

            {/* RIGHT SIDEBAR: Live Overview and Details */}
            <div className="lg:col-span-7 space-y-8">
              {activeSimulation ? (
                <>
                  {/* LIVE REAL-TIME CARDS SUMMARY */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Price Option Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative p-6 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] bg-slate-150 text-slate-600 font-bold px-2 py-0.5 rounded-full uppercase">
                            Tabela Price
                          </span>
                          <h4 className="font-bold text-slate-800 text-sm mt-2">Parcelas Fixas Estáveis</h4>
                        </div>
                        <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
                          <Coins className="w-5 h-5" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-xs text-slate-400">Prestação Mensal Única:</div>
                        <div className="text-2xl font-black text-slate-950">
                          {formatCurrency(activeSimulation.priceResult.firstPayment)}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-50 space-y-1.5 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>Total de Juros Pagos:</span>
                          <span className="font-semibold text-red-500">
                            {formatCurrency(activeSimulation.priceResult.totalInterest)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Custo de Saída do Bem:</span>
                          <span className="font-extrabold text-slate-800">
                            {formatCurrency(activeSimulation.priceResult.totalPaid)}
                          </span>
                        </div>
                      </div>

                      <button
                        id="btn-active-pdf-price"
                        className="w-full text-center text-xs py-2 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 transition-colors font-semibold text-slate-600 rounded-lg flex items-center justify-center gap-1.5 border border-slate-100"
                        onClick={() => generateSimulationPDF(activeSimulation, 'price')}
                      >
                        <FileDown className="w-4 h-4" />
                        Gerar Orçamento Price
                      </button>
                    </div>

                    {/* SAC Option Card */}
                    <div className="bg-indigo-50/20 rounded-2xl border border-indigo-150 shadow-sm overflow-hidden relative p-6 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full uppercase">
                            Tabela SAC
                          </span>
                          <h4 className="font-bold text-slate-800 text-sm mt-2">Parcelas Decrescentes</h4>
                        </div>
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                          <TrendingDown className="w-5 h-5" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">1ª Parcela vs Última:</div>
                        <div className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                          <span>{formatCurrency(activeSimulation.sacResult.firstPayment)}</span>
                          <span className="text-slate-400 font-normal">→</span>
                          <span className="text-indigo-600 font-black">
                            {formatCurrency(activeSimulation.sacResult.lastPayment)}
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-indigo-100/50 space-y-1.5 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>Total de Juros Pagos:</span>
                          <span className="font-semibold text-emerald-600">
                            {formatCurrency(activeSimulation.sacResult.totalInterest)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Economia sobre a Price:</span>
                          <span className="font-bold text-emerald-700">
                            {formatCurrency(
                              activeSimulation.priceResult.totalInterest -
                                activeSimulation.sacResult.totalInterest
                            )}
                          </span>
                        </div>
                      </div>

                      <button
                        id="btn-active-pdf-sac"
                        className="w-full text-center text-xs py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 shadow-md hover:shadow-xs transition-all font-semibold text-white rounded-lg flex items-center justify-center gap-1.5 mt-auto cursor-pointer"
                        onClick={() => generateSimulationPDF(activeSimulation, 'sac')}
                      >
                        <FileDown className="w-4 h-4" />
                        Gerar Orçamento SAC
                      </button>
                    </div>
                  </div>

                  {/* ECONOMY PROPOSAL PRO TIP */}
                  {activeSimulation.priceResult.totalInterest - activeSimulation.sacResult.totalInterest > 0 && (
                    <div className="p-5 bg-indigo-900 border border-indigo-850 text-white rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
                      <div className="flex gap-3 items-start">
                        <div className="p-1.5 bg-white/10 rounded-lg mt-0.5">
                          <DollarSign className="w-5 h-5 text-indigo-200" />
                        </div>
                        <div>
                          <h5 className="font-bold text-sm">Praticidade de Fechamento por Juros</h5>
                          <p className="text-xs text-indigo-100 ml-0 font-medium leading-relaxed">
                            Apresente ao cliente que, na <b>Tabela SAC</b>, ele economizará cerca de{' '}
                            <b>
                              {formatCurrency(
                                activeSimulation.priceResult.totalInterest -
                                  activeSimulation.sacResult.totalInterest
                              )}
                            </b>{' '}
                            em juros totais ao longo do prazo negociado de {activeSimulation.term} meses.
                          </p>
                        </div>
                      </div>

                      <button
                        id="btn-active-pdf-both"
                        className="px-4 py-2.5 bg-white text-indigo-900 hover:bg-slate-50 font-bold text-xs rounded-xl shadow-xs transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
                        onClick={() => generateSimulationPDF(activeSimulation, 'both')}
                      >
                        <FileDown className="w-4 h-4" />
                        Exportar Orçamento Unificado PDF
                      </button>
                    </div>
                  )}

                  {/* PAYMENT EVOLUTION DETAILS SCHEDULES */}
                  <InstallmentTable
                    priceResult={activeSimulation.priceResult}
                    sacResult={activeSimulation.sacResult}
                    term={activeSimulation.term}
                  />
                </>
              ) : (
                <div className="h-96 flex flex-col items-center justify-center bg-white border border-slate-200 rounded-2xl text-center">
                  <div className="p-4 bg-indigo-50 text-indigo-400 rounded-2xl animate-pulse">
                    <Calculator className="w-8 h-8" />
                  </div>
                  <h4 className="text-slate-700 font-semibold mt-3">Aguardando simulações...</h4>
                  <p className="text-slate-400 text-xs mt-1">Configure o formulário para computar opções.</p>
                </div>
              )}
            </div>

          </div>
        )}

        {currentTab === 'comparador' && (
          <ScenarioComparer
            selectedSimulations={comparisonSimulations}
            onRemoveCompare={handleToggleCompare}
            onClearCompare={handleClearCompare}
          />
        )}

        {currentTab === 'ajuda' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-8 max-w-4xl mx-auto" id="help-faq-panel">
            <div>
              <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-md tracking-wider uppercase">
                Guia Teórico e Comercial
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-3 tracking-tight">
                Como usar SAC e Price para Fechar Vendas?
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                Conhecimento técnico que faz corretores e vendedores ganharem autoridade e confiança diante dos clientes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-medium">
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-slate-950 text-white text-[10px] font-bold flex items-center justify-center">1</span>
                  Tabela Price (Fórmula Francesa)
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed font-normal">
                  As parcelas permanecem rigorosamente <b>iguais e fixas</b> durante todo o financiamento. No início, a maior parte do dinheiro da parcela é usada para pagar juros e pouca coisa vai para amortizar a dívida real. Ao longo do tempo, a receita inverte.
                </p>
                <div className="text-[11px] text-indigo-600 font-bold">
                  Melhor para: Clientes que querem ter segurança de orçamento, sabendo exatamente quanto pagarão do início ao fim sem surpresas.
                </div>
              </div>

              <div className="p-5 rounded-xl bg-indigo-50/20 border border-indigo-100 space-y-3">
                <h4 className="font-bold text-indigo-900 text-sm flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center font-mono">2</span>
                  Sistema SAC (Amortização Constante)
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed font-normal">
                  A amortização (pagamento da dívida real) é idêntica todos os meses. Como o saldo devedor diminui rápido, os juros cobrados diminuem gradativamente a cada parcela. Isso gera <b> prestações decrescentes</b>, onde a primeira parcela é mais alta e a última é ínfima.
                </p>
                <div className="text-[11px] text-indigo-600 font-bold">
                  Melhor para: Investidores e clientes com perfil moderado que desejam economizar juros e pretendem liquidar ou amortizar antecipadamente.
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-slate-850 text-sm">F.A.Q Rápida do Vendedor</h4>
              <div className="divide-y divide-slate-100 text-xs">
                
                <div className="py-3.5 space-y-1">
                  <span className="font-bold text-slate-700">Por que o SAC sempre dá um montante de juros menor do que a Price?</span>
                  <p className="text-slate-500 leading-relaxed font-normal">
                    No SAC, você começa a abater a dívida principal em parcelas maiores logo desde o início. Com o saldo devedor caindo rapidamente desde o primeiro mês, a base de cálculo para a incidência dos juros mensais encolhe. Na Price, a amortização inicial é muito mais lenta, fazendo incidir juros sobre uma dívida maior por mais tempo.
                  </p>
                </div>

                <div className="py-3.5 space-y-1">
                  <span className="font-bold text-slate-700">Qual argumento de venda usar para convencer meu cliente com SAC?</span>
                  <p className="text-slate-500 leading-relaxed font-normal">
                    Use o argumento do fôlego financeiro futuro. Diga a ele: "O senhor começará pagando esse valor cheio agora, porém todo mês sua prestação ficará mais barata. Com o passar do tempo, este financiamento irá sumir do seu orçamento, deixando espaço para planejamento familiar e novas conquistas."
                  </p>
                </div>

                <div className="py-3.5 space-y-1">
                  <span className="font-bold text-slate-700">E quando oferecer a Tabela Price?</span>
                  <p className="text-slate-500 leading-relaxed font-normal">
                    Ofereça quando o cliente tiver um teto orçamentário rígido para as primeiras parcelas e não puder comportar a prestação inicial mais elevada exigida pelo SAC. Explique a ele que as parcelas fixas darão estabilidade absoluta ao planejamento mensal de contas.
                  </p>
                </div>

              </div>
            </div>

          </div>
        )}
      </main>

      {/* FOOTER BAR */}
      <footer className="bg-slate-900 text-slate-400 py-6 text-xs text-center border-t border-slate-850 mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p>
            <b>© 2026 Calculadora de Financiamento</b> — Software de Agilidade de Vendas e Negociações Corporativas.
          </p>
          <p className="text-slate-500">
            Simulações financeiras com juros compostos. Os cálculos seguem as normas matemáticas comerciais usuais das tabelas SAC e Price vigentes no Brasil.
          </p>
        </div>
      </footer>

      {/* CHATBOT FLOATING BUTTON */}
      <div className="fixed bottom-6 right-6 z-45 flex flex-col items-end gap-3 pointer-events-none">
        {/* Help tooltip popover */}
        {!chatOpen && (
          <div className="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-lg border border-slate-800 animate-bounce pointer-events-auto cursor-pointer" onClick={() => setChatOpen(true)}>
             💡 Dúvidas com o cálculo? Fale comigo!
          </div>
        )}
        
        {/* Core FAB Button */}
        <button
          id="btn-trigger-ai-chat"
          onClick={() => setChatOpen(!chatOpen)}
          className={`h-14 w-14 rounded-full flex items-center justify-center text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 pointer-events-auto cursor-pointer ${
            chatOpen 
              ? 'bg-slate-800 hover:bg-slate-900 border border-slate-700' 
              : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
          }`}
        >
          {chatOpen ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
        </button>
      </div>

      {/* CHATBOT SIDE SLIDE-OVER DRAWER */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity duration-300">
          {/* Background overlay click-off element */}
          <div className="absolute inset-0 -z-10" onClick={() => setChatOpen(false)} />
          
          {/* Main Panel Content */}
          <div className="w-full max-w-md sm:max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-slate-150 relative">
            
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-150 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-600 rounded-xl relative">
                  <Bot className="w-5 h-5 text-white" />
                  <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-400 border border-indigo-900" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-tight">Consultor de Financiamento AI</h3>
                  <p className="text-[10px] text-indigo-200 font-semibold tracking-wide">
                    {activeSimulation ? `Analisando proposta de: ${activeSimulation.clientName}` : 'Pronto para simulações'}
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setChatOpen(false)}
                className="p-1.5 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chat Messages Log */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50">
              
              {/* Bot Welcome Greeting Message */}
              {chatMessages.length === 0 && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-150 p-4 rounded-2xl rounded-tl-none space-y-3 shadow-xs">
                    <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                      Olá! Sou o seu assistente de vendas e cálculos financeiros. 📊
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Estou munido com as informações das tabelas <b>Price</b> e <b>SAC</b> da simulação selecionada na tela. Você pode me perguntar coisas como:
                    </p>
                    <ul className="text-xs text-slate-500 space-y-1.5 list-disc pl-4">
                      <li>Qual gerará menor parcela no final?</li>
                      <li>Qual a principal diferença entre SAC e Price?</li>
                      <li>Análise detalhada de juros da proposta atual.</li>
                    </ul>
                  </div>

                  {/* Suggested Query Tags */}
                  <div className="space-y-2">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider pl-1">Como começar:</p>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        onClick={() => handleSendChatMessage('Qual a menor parcela disponível se eu tenho só 10% de entrada?')}
                        className="text-left text-xs bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 p-2.5 rounded-xl transition-all shadow-2xs font-semibold cursor-pointer"
                      >
                        💡 "Qual a menor parcela se eu tiver só 10% de entrada?"
                      </button>
                      <button
                        onClick={() => handleSendChatMessage('Me ajude com argumentos para convencer o cliente a fechar na Tabela SAC.')}
                        className="text-left text-xs bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 p-2.5 rounded-xl transition-all shadow-2xs font-semibold cursor-pointer"
                      >
                        📈 "Argumentos comerciais fortes para a Tabela SAC."
                      </button>
                      <button
                        onClick={() => handleSendChatMessage('Compare a diferença do juro total entre SAC e Price nesta simulação.')}
                        className="text-left text-xs bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 p-2.5 rounded-xl transition-all shadow-2xs font-semibold cursor-pointer"
                      >
                        💰 "Quanto o cliente economizará em juros no SAC?"
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Dynamic Map of Conversation */}
              {chatMessages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl p-4.5 text-xs leading-relaxed shadow-xs ${
                        isUser
                          ? 'bg-indigo-600 text-white rounded-tr-none font-medium'
                          : 'bg-white text-slate-800 border border-slate-150 rounded-tl-none font-normal'
                      }`}
                    >
                      {isUser ? (
                        <div className="whitespace-pre-line">{msg.parts[0].text}</div>
                      ) : (
                        <div className="markdown-body text-slate-700 space-y-1.5">
                          <Markdown
                            components={{
                              h1: ({node, ...props}) => <h1 className="text-sm font-bold text-slate-900 mt-2 mb-1" {...props} />,
                              h2: ({node, ...props}) => <h2 className="text-xs font-bold text-slate-900 mt-2 mb-1" {...props} />,
                              h3: ({node, ...props}) => <h3 className="text-xs font-bold text-slate-950 mt-1.5 mb-1" {...props} />,
                              p: ({node, ...props}) => <p className="mb-1 leading-relaxed" {...props} />,
                              ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2 space-y-1 text-slate-650" {...props} />,
                              ol: ({node, ...props}) => <ol className="list-decimal pl-4 mb-2 space-y-1 text-slate-650" {...props} />,
                              li: ({node, ...props}) => <li className="mb-0.5" {...props} />,
                              strong: ({node, ...props}) => <strong className="font-bold text-slate-900" {...props} />,
                              code: ({node, ...props}) => <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px] text-indigo-700" {...props} />,
                              hr: ({node, ...props}) => <hr className="my-2 border-slate-250" {...props} />
                            }}
                          >
                            {msg.parts[0].text}
                          </Markdown>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* AI Loading State */}
              {isAiLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-150 rounded-2xl rounded-tl-none p-4 text-xs flex items-center gap-2.5 shadow-2xs text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-650" />
                    <span>Calculando cenários financeiros...</span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Input Submission Area */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChatMessage(chatInputMessage);
              }}
              className="p-4 border-t border-slate-150 bg-white flex items-center gap-2.5"
            >
              <input
                id="inp-chat-message"
                type="text"
                placeholder="Peça sugestões ou simule juros..."
                value={chatInputMessage}
                disabled={isAiLoading}
                onChange={(e) => setChatInputMessage(e.target.value)}
                className="flex-1 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:border-indigo-500 outline-none rounded-xl px-4 py-3 text-xs text-slate-900 transition-all font-medium disabled:opacity-50"
              />
              <button
                id="btn-send-message"
                type="submit"
                disabled={!chatInputMessage.trim() || isAiLoading}
                className="h-10 w-10 shrink-0 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-slate-100 text-white disabled:text-slate-400 rounded-xl flex items-center justify-center shadow-md hover:shadow-lg disabled:shadow-none transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

          </div>
        </div>
      )}
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Simulation } from '../types';
import { createSimulation, formatCurrency } from '../utils/finance';
import { PlusCircle, RotateCcw, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';

interface FinanceFormProps {
  onCalculate: (simulation: Simulation) => void;
  onSave: (simulation: Simulation) => void;
  activeSimulation: Simulation | null;
}

export default function FinanceForm({ onCalculate, onSave, activeSimulation }: FinanceFormProps) {
  const [clientName, setClientName] = useState('');
  const [assetValue, setAssetValue] = useState(100000);
  const [downPayment, setDownPayment] = useState(20000);
  const [interestRate, setInterestRate] = useState(1.2);
  const [interestRateType, setInterestRateType] = useState<'monthly' | 'annual'>('monthly');
  const [term, setTerm] = useState(48);
  const [notes, setNotes] = useState('');

  const lastCalculatedIdRef = useRef<string | null>(null);

  // Automatically update input fields if we select a simulation from history
  useEffect(() => {
    if (activeSimulation && activeSimulation.id !== lastCalculatedIdRef.current) {
      setClientName(
        activeSimulation.clientName === 'Cliente sem Nome' || activeSimulation.clientName === 'Cliente'
          ? ''
          : activeSimulation.clientName
      );
      setAssetValue(activeSimulation.assetValue);
      setDownPayment(activeSimulation.downPayment);
      setInterestRate(activeSimulation.interestRate);
      setInterestRateType(activeSimulation.interestRateType);
      setTerm(activeSimulation.term);
      setNotes(activeSimulation.notes || '');
      lastCalculatedIdRef.current = activeSimulation.id;
    }
  }, [activeSimulation]);

  const financedAmount = Math.max(0, assetValue - downPayment);
  const downPaymentPercent = assetValue > 0 ? (downPayment / assetValue) * 100 : 0;

  // Real-time recalculation
  useEffect(() => {
    const sim = createSimulation(
      clientName || 'Cliente',
      assetValue,
      downPayment,
      interestRate,
      interestRateType,
      term,
      notes
    );
    lastCalculatedIdRef.current = sim.id;
    onCalculate(sim);
  }, [clientName, assetValue, downPayment, interestRate, interestRateType, term, notes]);

  const handleReset = () => {
    setClientName('');
    setAssetValue(100000);
    setDownPayment(20000);
    setInterestRate(1.2);
    setInterestRateType('monthly');
    setTerm(48);
    setNotes('');
  };

  const handleQuickPercent = (percent: number) => {
    const calculatedDown = (assetValue * percent) / 100;
    setDownPayment(Number(calculatedDown.toFixed(2)));
  };

  const handleSaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSim = createSimulation(
      clientName || 'Cliente sem Nome',
      assetValue,
      downPayment,
      interestRate,
      interestRateType,
      term,
      notes
    );
    onSave(finalSim);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="financial-form">
      {/* Header Form */}
      <div className="bg-indigo-950 px-6 py-5 text-white">
        <h3 className="font-bold text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-300" />
          Configurar Financiamento
        </h3>
        <p className="text-indigo-200/80 text-xs mt-1 font-medium">
          Insira as informações básicas para simular Price e SAC instantaneamente.
        </p>
      </div>

      <form onSubmit={handleSaveClick} className="p-6 space-y-6">
        {/* Cliente Nome */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Nome do Cliente
          </label>
          <input
            id="input-client-name"
            type="text"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
            placeholder="Ex: João da Silva / Empresa Alfa"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
          />
        </div>

        {/* Valor Total do Bem */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Valor Total do Bem
            </label>
            <span className="text-indigo-600 font-extrabold text-sm font-mono">
              {formatCurrency(assetValue)}
            </span>
          </div>
          <div className="flex gap-4 items-center">
            <input
              id="input-asset-value"
              type="number"
              min="1"
              step="any"
              className="w-1/3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              value={assetValue}
              onChange={(e) => setAssetValue(Math.max(0, Number(e.target.value)))}
            />
            <input
              id="slider-asset-value"
              type="range"
              min="5000"
              max="1500000"
              step="5000"
              className="w-2/3 accent-indigo-600 cursor-pointer h-1.5 bg-slate-150 rounded-lg"
              value={Math.min(1500000, assetValue)}
              onChange={(e) => setAssetValue(Number(e.target.value))}
            />
          </div>
        </div>

        {/* Entrada com Presets */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Valor de Entrada (Sinal)
            </label>
            <span className="text-indigo-600 font-extrabold text-sm font-mono">
              {formatCurrency(downPayment)} ({downPaymentPercent.toFixed(1)}%)
            </span>
          </div>
          <div className="flex gap-4 items-center">
            <input
              id="input-down-payment"
              type="number"
              min="0"
              max={assetValue}
              step="any"
              className="w-1/3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              value={downPayment}
              onChange={(e) => setDownPayment(Math.min(assetValue, Math.max(0, Number(e.target.value))))}
            />
            <input
              id="slider-down-payment"
              type="range"
              min="0"
              max={assetValue}
              step="1000"
              className="w-2/3 accent-indigo-600 cursor-pointer h-1.5 bg-slate-150 rounded-lg"
              value={downPayment}
              onChange={(e) => setDownPayment(Number(e.target.value))}
            />
          </div>
          {/* Quick Percent Presets */}
          <div className="flex flex-wrap gap-2 mt-3">
            {[10, 20, 30, 50].map((pct) => (
              <button
                key={pct}
                type="button"
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all font-semibold ${
                  Math.abs(downPaymentPercent - pct) < 0.5
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-150/80'
                }`}
                onClick={() => handleQuickPercent(pct)}
              >
                {pct}% Entrada
              </button>
            ))}
          </div>
        </div>

        {/* Valor Financiado */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center font-sans">
          <div className="text-xs text-slate-400 font-bold tracking-wider uppercase">VALOR REAL FINANCIADO</div>
          <div className="text-lg font-extrabold text-indigo-950 font-mono">{formatCurrency(financedAmount)}</div>
        </div>

        {/* Taxa de Juros e Prazo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Taxa de Juros */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Taxa de Juros
              </label>
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md transition-all ${
                    interestRateType === 'monthly'
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  onClick={() => setInterestRateType('monthly')}
                >
                  a.m.
                </button>
                <button
                  type="button"
                  className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md transition-all ${
                    interestRateType === 'annual'
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  onClick={() => setInterestRateType('annual')}
                >
                  a.a.
                </button>
              </div>
            </div>
            <div className="flex gap-2 items-center">
              <input
                id="input-interest-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                className="w-24 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                value={interestRate}
                onChange={(e) => setInterestRate(Math.max(0, Number(e.target.value)))}
              />
              <input
                id="slider-interest-rate"
                type="range"
                min="0.1"
                max={interestRateType === 'monthly' ? '15' : '150'}
                step="0.05"
                className="flex-1 accent-indigo-600 cursor-pointer h-1.5 bg-slate-150 rounded-lg"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Prazo (Meses) */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Prazo (Meses)
              </label>
              <span className="text-indigo-950 text-xs font-bold font-mono">{term} parcelas</span>
            </div>
            <div className="flex gap-2 items-center">
              <input
                id="input-term"
                type="number"
                min="1"
                max="360"
                step="1"
                className="w-20 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                value={term}
                onChange={(e) => setTerm(Math.max(1, Number(e.target.value)))}
              />
              <input
                id="slider-term"
                type="range"
                min="6"
                max="240"
                step="6"
                className="flex-1 accent-indigo-600 cursor-pointer h-1.5 bg-slate-150 rounded-lg"
                value={Math.min(240, term)}
                onChange={(e) => setTerm(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Warnings */}
        {financedAmount === 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-800 text-xs">
            <AlertTriangle className="w-4.5 h-4.5 shrink-0 text-amber-600 mt-0.5" />
            <p>O valor da entrada cobre todo o valor do bem. Não haverá necessidade de financiamento.</p>
          </div>
        )}

        {interestRate > (interestRateType === 'monthly' ? 5 : 60) && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-800 text-xs">
            <AlertTriangle className="w-4.5 h-4.5 shrink-0 text-amber-600 mt-0.5" />
            <p>A taxa de juros informada está acima da média comercial padrão. Certifique-se de que o percentual está correto.</p>
          </div>
        )}

        {/* Observações */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Observações Adicionais (sairão no orçamento em PDF)
          </label>
          <textarea
            id="input-notes"
            rows={2}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
            placeholder="Ex: Condições válidas até o final do mês. Isenção de IPVA inclusa no plano."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* Controles de Ação */}
        <div className="flex gap-3 justify-end pt-4 border-t border-slate-150">
          <button
            id="btn-reset-form"
            type="button"
            className="px-4 py-2.5 text-sm font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-50 active:bg-slate-100 rounded-xl transition-all flex items-center gap-1.5"
            onClick={handleReset}
          >
            <RotateCcw className="w-4 h-4" />
            Limpar Campos
          </button>
          
          <button
            id="btn-save-simulation"
            type="submit"
            disabled={financedAmount === 0}
            className="px-5 py-2.5 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl shadow-md hover:shadow shadow-indigo-100 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Salvar no Histórico
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Simulation } from '../types';
import { formatCurrency, formatPercent } from '../utils/finance';
import { generateSimulationPDF } from '../utils/pdfGenerator';
import { Trash2, FileDown, Eye, CopyCheck, FileText, ArrowRight, Layers } from 'lucide-react';

interface SimulationHistoryProps {
  history: Simulation[];
  selectedCompareIds: string[];
  onToggleCompare: (id: string) => void;
  onSelectActive: (simulation: Simulation) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export default function SimulationHistory({
  history,
  selectedCompareIds,
  onToggleCompare,
  onSelectActive,
  onDelete,
  onClearAll
}: SimulationHistoryProps) {
  
  const handleExportPDF = (sim: Simulation) => {
    generateSimulationPDF(sim, 'both');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden" id="simulation-history">
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-800 text-base">Histórico de Simulações Gravadas</h3>
          <p className="text-xs text-slate-400">Consulte ou compare propostas geradas anteriormente.</p>
        </div>
        {history.length > 0 && (
          <button
            id="btn-clear-history"
            type="button"
            className="text-xs text-red-500 hover:text-red-700 font-semibold hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
            onClick={onClearAll}
          >
            Limpar Todo Histórico
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="py-12 text-center">
          <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
            <Layers className="w-8 h-8" />
          </div>
          <h4 className="text-sm font-semibold text-slate-700">Nenhuma simulação salva</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto px-4">
            Preencha os dados de financiamento no painel à esquerda e clique em <b>"Salvar no Histórico"</b> para guardar simulações para comparação.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
          {history.map((sim, index) => {
            const isComparing = selectedCompareIds.includes(sim.id);
            const isCompareFull = selectedCompareIds.length >= 3 && !isComparing;

            return (
              <div
                key={sim.id}
                className={`p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all duration-200 ${
                  isComparing ? 'bg-indigo-50/30 border-l-4 border-indigo-500' : 'hover:bg-slate-50/50 border-l-4 border-transparent'
                }`}
              >
                {/* Information Card */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 truncate text-sm">
                      {sim.clientName}
                    </span>
                    <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider font-mono">
                      #{sim.id.substring(0, 5)}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {new Date(sim.createdAt).toLocaleDateString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-semibold font-sans">
                    <div>
                      Bem: <span className="text-slate-800 font-bold font-mono">{formatCurrency(sim.assetValue)}</span>
                    </div>
                    <div>
                      Financiado:{' '}
                      <span className="text-slate-800 font-bold font-mono">{formatCurrency(sim.financedAmount)}</span>
                    </div>
                    <div>
                      Prazo: <span className="text-slate-800 font-bold font-mono">{sim.term} meses</span>
                    </div>
                    <div>
                      Taxa:{' '}
                      <span className="text-slate-800 font-bold font-mono">
                        {sim.interestRate}% {sim.interestRateType === 'monthly' ? 'a.m.' : 'a.a.'}
                      </span>
                    </div>
                  </div>

                  {sim.notes && (
                    <div className="text-xs text-slate-400 italic truncate max-w-lg">
                      Obs: "{sim.notes}"
                    </div>
                  )}
                </div>

                {/* Actions Panel */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Compare Selection Toggle */}
                  <label
                    className={`flex items-center gap-2 cursor-pointer text-xs px-3 py-1.5 rounded-xl border transition-all duration-150 ${
                      isComparing
                        ? 'bg-indigo-600 text-white border-indigo-600 font-bold shadow-sm'
                        : isCompareFull
                        ? 'bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed opacity-50'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:border-slate-300 font-semibold shadow-xs'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="accent-indigo-600 rounded hidden"
                      checked={isComparing}
                      disabled={isCompareFull}
                      onChange={() => onToggleCompare(sim.id)}
                    />
                    <CopyCheck className="w-4 h-4" />
                    {isComparing ? 'Selecionado' : 'Comparar'}
                  </label>

                  {/* Load as Active Form */}
                  <button
                    id={`btn-load-sim-${index}`}
                    type="button"
                    title="Editar ou ver simulação ativa"
                    className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition-colors border border-slate-200 bg-white"
                    onClick={() => onSelectActive(sim)}
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  {/* Export PDF Button */}
                  <button
                    id={`btn-pdf-sim-${index}`}
                    type="button"
                    title="Exportar orçamento em PDF"
                    className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-lg transition-colors border border-slate-200 bg-white"
                    onClick={() => handleExportPDF(sim)}
                  >
                    <FileDown className="w-4 h-4" />
                  </button>

                  {/* Delete simulation */}
                  <button
                    id={`btn-delete-sim-${index}`}
                    type="button"
                    title="Excluir do histórico"
                    className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors border border-slate-200 bg-white"
                    onClick={() => onDelete(sim.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      
      {selectedCompareIds.length > 0 && (
        <div className="bg-indigo-950 p-4 flex items-center justify-between text-white border-t border-indigo-900">
          <div className="flex items-center gap-3">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
            </span>
            <span className="text-xs text-indigo-200 font-medium">
               {selectedCompareIds.length} {selectedCompareIds.length === 1 ? 'proposta selecionada' : 'propostas selecionadas'} para comparação side-by-side.
            </span>
          </div>

          <div className="text-xs font-bold text-indigo-300">
            Compare clicando na aba de Comparação acima.
          </div>
        </div>
      )}
    </div>
  );
}

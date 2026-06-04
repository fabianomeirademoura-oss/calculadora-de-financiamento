/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Simulation } from '../types';
import { formatCurrency } from '../utils/finance';
import { generateSimulationPDF } from '../utils/pdfGenerator';
import { Layers, Sparkles, FileDown, TrendingDown, RefreshCcw, HelpCircle } from 'lucide-react';

interface ScenarioComparerProps {
  selectedSimulations: Simulation[];
  onRemoveCompare: (id: string) => void;
  onClearCompare: () => void;
}

export default function ScenarioComparer({
  selectedSimulations,
  onRemoveCompare,
  onClearCompare
}: ScenarioComparerProps) {
  const [chartSystem, setChartSystem] = useState<'price' | 'sac'>('price');

  if (selectedSimulations.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center" id="scenario-comparer-empty">
        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <Layers className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-800">Comparador de Cenários Adormecido</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          No painel de Histórico, selecione os boxes de <b>"Comparar"</b> em até 3 propostas salvas para visualizar uma comparação side-by-side extremamente detalhada e acelerar as negociações.
        </p>
      </div>
    );
  }

  // Find max installment value across all simulated installments of selected scenarios to scale charts
  let maxInstallmentValue = 1;
  selectedSimulations.forEach(sim => {
    const result = chartSystem === 'price' ? sim.priceResult : sim.sacResult;
    result.installments.forEach(inst => {
      if (inst.payment > maxInstallmentValue) maxInstallmentValue = inst.payment;
    });
  });

  // SVG Chart Dimensions
  const chartWidth = 700;
  const chartHeight = 260;
  const paddingLeft = 60;
  const paddingRight = 30;
  const paddingTop = 20;
  const paddingBottom = 40;

  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;

  // Let's draw plotting paths
  const getSimPath = (sim: Simulation) => {
    const result = chartSystem === 'price' ? sim.priceResult : sim.sacResult;
    const count = result.installments.length;
    if (count === 0) return '';
    
    return result.installments.map((inst, idx) => {
      const x = paddingLeft + (idx / (count - 1)) * plotWidth;
      const y = paddingTop + plotHeight - (inst.payment / maxInstallmentValue) * plotHeight;
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  const getSimAmortizationPath = (sim: Simulation) => {
    const result = chartSystem === 'price' ? sim.priceResult : sim.sacResult;
    const count = result.installments.length;
    if (count === 0) return '';
    
    return result.installments.map((inst, idx) => {
      const x = paddingLeft + (idx / (count - 1)) * plotWidth;
      const y = paddingTop + plotHeight - (inst.amortization / maxInstallmentValue) * plotHeight;
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  const colors = [
    { border: 'stroke-indigo-600', fill: 'bg-indigo-600', text: 'text-indigo-600', hex: '#4f46e5' },
    { border: 'stroke-sky-500', fill: 'bg-sky-500', text: 'text-sky-500', hex: '#0ea5e9' },
    { border: 'stroke-amber-500', fill: 'bg-amber-500', text: 'text-amber-500', hex: '#f59e0b' }
  ];

  return (
    <div className="space-y-6" id="scenario-comparer">
      
      {/* Title block */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-md tracking-wide uppercase">
            Modo Comparador Ativado
          </span>
          <h2 className="text-xl font-bold text-slate-800 mt-2 flex items-center gap-2">
            Análise Comparativa de Cenários ({selectedSimulations.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare propostas e escolha o melhor sistema de amortização para fechar o negócio.
          </p>
        </div>

        <button
          id="btn-clear-compare-top"
          type="button"
          className="text-xs font-semibold text-slate-500 hover:text-indigo-600 border border-slate-200 hover:border-indigo-300 rounded-xl px-4 py-2.5 bg-slate-50 hover:bg-white transition-all cursor-pointer"
          onClick={onClearCompare}
        >
          Limpar Comparação
        </button>
      </div>

      {/* Side-by-Side Comparison Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-indigo-600" />
          <h4 className="font-bold text-slate-800 text-sm">Quadro Comparativo de Simulações</h4>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                <th className="py-4 px-6 w-1/4">Métrica / Atributo</th>
                {selectedSimulations.map((sim, idx) => (
                  <th key={sim.id} className="py-4 px-6 text-center w-1/4">
                    <div className="flex flex-col items-center">
                      <span className={`w-3.5 h-3.5 rounded-full ${colors[idx % 3].fill} mb-1`} />
                      <span className="text-slate-700 font-bold max-w-[150px] truncate block text-xs">
                        {sim.clientName}
                      </span>
                      <span className="text-[9px] text-slate-400 normal-case font-normal mt-0.5">
                        Cod: #{sim.id.substring(0, 5)}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-100 text-xs">
              {/* Asset Value */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">Valor Total do Bem</td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center text-slate-800 font-medium">
                    {formatCurrency(sim.assetValue)}
                  </td>
                ))}
              </tr>

              {/* Down Payment */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">Entrada (Sinal)</td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center text-slate-800">
                    {formatCurrency(sim.downPayment)}
                    <span className="text-[10px] text-slate-400 ml-1">
                      ({((sim.downPayment / sim.assetValue) * 100).toFixed(0)}%)
                    </span>
                  </td>
                ))}
              </tr>

              {/* Financed Value */}
              <tr className="hover:bg-slate-50/20 bg-slate-50/30">
                <td className="py-3 px-6 font-semibold text-slate-700">Valor Financiado</td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center font-bold text-slate-900">
                    {formatCurrency(sim.financedAmount)}
                  </td>
                ))}
              </tr>

              {/* Term */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">Prazo de Financiamento</td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center text-slate-800">
                    {sim.term} meses
                  </td>
                ))}
              </tr>

              {/* Interest rate */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">Taxa de Juros</td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center text-slate-800 font-medium">
                    {sim.interestRate}% ao {sim.interestRateType === 'monthly' ? 'mês' : 'ano'}
                  </td>
                ))}
              </tr>

              {/* First Installment COMPARE */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">
                  Parcela Inicial
                </td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center">
                    <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-600">
                      <div>
                        Price:{' '}
                        <span className="font-bold text-slate-800">
                          {formatCurrency(sim.priceResult.firstPayment)}
                        </span>
                      </div>
                      <div>
                        SAC:{' '}
                        <span className="font-bold text-slate-800">
                          {formatCurrency(sim.sacResult.firstPayment)}
                        </span>
                      </div>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Last Installment COMPARE */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">
                  Parcela Final
                </td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center">
                    <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-600">
                      <div>
                        Price:{' '}
                        <span className="font-bold text-slate-800">
                          {formatCurrency(sim.priceResult.lastPayment)}
                        </span>
                      </div>
                      <div>
                        SAC:{' '}
                        <span className="font-bold text-slate-800 text-indigo-600">
                          {formatCurrency(sim.sacResult.lastPayment)}
                        </span>
                      </div>
                    </div>
                  </td>
                ))}
              </tr>

              {/* Price Financed + Interest */}
              <tr className="hover:bg-slate-50/20 bg-indigo-50/10">
                <td className="py-3.5 px-6 font-semibold text-indigo-900">
                  Total Juros (Tabela Price)
                </td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3.5 px-6 text-center">
                    <span className="font-bold text-red-600">
                      {formatCurrency(sim.priceResult.totalInterest)}
                    </span>
                  </td>
                ))}
              </tr>

              {/* SAC Financed + Interest */}
              <tr className="hover:bg-slate-50/20 bg-emerald-50/10">
                <td className="py-3.5 px-6 font-semibold text-emerald-900">
                  Total Juros (Tabela SAC)
                </td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3.5 px-6 text-center">
                    <span className="font-bold text-emerald-600">
                      {formatCurrency(sim.sacResult.totalInterest)}
                    </span>
                    <span className="block text-[10px] text-emerald-700 font-medium">
                      (Economia em Juros:{' '}
                      {formatCurrency(
                        sim.priceResult.totalInterest - sim.sacResult.totalInterest
                      )}
                      )
                    </span>
                  </td>
                ))}
              </tr>

              {/* TOTAL COST Price (Asset + Juros) */}
              <tr className="hover:bg-slate-50/20">
                <td className="py-3 px-6 font-semibold text-slate-700">
                  Custo Total Geral (Price)
                </td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center">
                    <span className="font-bold text-slate-800">
                      {formatCurrency(sim.priceResult.totalPaid + sim.downPayment)}
                    </span>
                  </td>
                ))}
              </tr>

              {/* TOTAL COST SAC (Asset + Juros) */}
              <tr className="hover:bg-slate-50/20 bg-slate-50/50">
                <td className="py-3 px-6 font-semibold text-slate-700">
                  Custo Total Geral (SAC)
                </td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-3 px-6 text-center">
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(sim.sacResult.totalPaid + sim.downPayment)}
                    </span>
                  </td>
                ))}
              </tr>

              {/* Quick PDFs */}
              <tr>
                <td className="py-4 px-6 font-semibold text-slate-700">Ações de Entrega</td>
                {selectedSimulations.map((sim) => (
                  <td key={sim.id} className="py-4 px-6 text-center">
                    <div className="flex flex-col gap-1.5 items-center justify-center">
                      <button
                        type="button"
                        className="text-[10px] bg-slate-900 text-white font-semibold hover:bg-slate-800 rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1 transition-all"
                        onClick={() => generateSimulationPDF(sim, 'both')}
                      >
                        <FileDown className="w-3 h-3" />
                        PDF Completo
                      </button>
                      <button
                        type="button"
                        className="text-[10px] text-slate-500 hover:text-slate-800 block hover:underline"
                        onClick={() => generateSimulationPDF(sim, 'price')}
                      >
                        PDF Tabela Price
                      </button>
                      <button
                        type="button"
                        className="text-[10px] text-slate-500 hover:text-slate-800 block hover:underline"
                        onClick={() => generateSimulationPDF(sim, 'sac')}
                      >
                        PDF Tabela SAC
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Visual Chart Graphic with Custom SVG */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-bold text-slate-800 text-sm">Curva Comparativa do Valor das Parcelas</h4>
            <p className="text-xs text-slate-400">Mudanças nos valores mensais à medida que o tempo avança.</p>
          </div>

          {/* Chart Controls */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                chartSystem === 'price'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              onClick={() => setChartSystem('price')}
            >
              Price (Mensalidade Constante)
            </button>
            <button
              type="button"
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                chartSystem === 'sac'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              onClick={() => setChartSystem('sac')}
            >
              SAC (Mensalidade Decrescente)
            </button>
          </div>
        </div>

        {/* The SVG Container */}
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full min-w-[600px] h-[260px] bg-slate-50 rounded-xl"
            id="simulation-svg-chart"
          >
            {/* Grid Lines */}
            {Array.from({ length: 5 }).map((_, idx) => {
              const yVal = paddingTop + (idx / 4) * plotHeight;
              const label = maxInstallmentValue - (idx / 4) * maxInstallmentValue;
              return (
                <g key={idx}>
                  <line
                    x1={paddingLeft}
                    y1={yVal}
                    x2={chartWidth - paddingRight}
                    y2={yVal}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingLeft - 8}
                    y={yVal + 3}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="9.5px"
                    fontWeight="500"
                  >
                    {formatCurrency(label).substring(0, 11)}
                  </text>
                </g>
              );
            })}

            {/* X-Axis monthly indices */}
            <line
              x1={paddingLeft}
              y1={chartHeight - paddingBottom}
              x2={chartWidth - paddingRight}
              y2={chartHeight - paddingBottom}
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            {/* Months indicators (beginning, middle, end) */}
            <g fill="#64748b" fontSize="10px" fontWeight="500" textAnchor="middle">
              <text x={paddingLeft} y={chartHeight - paddingBottom + 16}>Mês 1</text>
              <text x={paddingLeft + plotWidth / 2} y={chartHeight - paddingBottom + 16}>Meio do Prazo</text>
              <text x={chartWidth - paddingRight} y={chartHeight - paddingBottom + 16}>Mês Final</text>
            </g>

            {/* Plotted Line Paths for each simulation */}
            {selectedSimulations.map((sim, idx) => (
              <g key={sim.id}>
                {/* Main Curve */}
                <path
                  d={getSimPath(sim)}
                  fill="none"
                  className={colors[idx % 3].border}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Draw dashed line of Constant Amortization (SAC) or base to visualize if SAC is checked */}
                {chartSystem === 'sac' && (
                  <path
                    d={getSimAmortizationPath(sim)}
                    fill="none"
                    className={colors[idx % 3].border}
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.6"
                  />
                )}
              </g>
            ))}

            <g transform={`translate(${paddingLeft + 15}, ${paddingTop + 10})`}>
              <rect x="0" y="0" width="220" height="40" rx="6" fill="#0f172a" fillOpacity="0.85" />
              <text x="12" y="16" fill="#ffffff" fontSize="9px" fontWeight="600">
                Lenda:
              </text>
              <text x="12" y="28" fill="#cbd5e1" fontSize="8.5px">
                {chartSystem === 'price' 
                  ? '• Linhas representam valor fixo de PMT.' 
                  : '• Linhas contínuas são parcelas; tratilhadas amortiz.'}
              </text>
            </g>
          </svg>
        </div>

        {/* Legend dots */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold pt-1">
          {selectedSimulations.map((sim, idx) => (
            <div key={sim.id} className="flex items-center gap-2">
              <span className={`w-3.5 h-3.5 rounded-full ${colors[idx % 3].fill}`} />
              <span className="text-slate-700">
                {sim.clientName} (#{sim.id.substring(0, 5)})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

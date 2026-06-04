/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CalculationResult } from '../types';
import { formatCurrency } from '../utils/finance';
import { Calendar, Search, ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';

interface InstallmentTableProps {
  priceResult: CalculationResult;
  sacResult: CalculationResult;
  term: number;
}

export default function InstallmentTable({ priceResult, sacResult, term }: InstallmentTableProps) {
  const [activeSystem, setActiveSystem] = useState<'price' | 'sac'>('price');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12; // Show 1 year of installments at a time

  const activeResult = activeSystem === 'price' ? priceResult : sacResult;

  // Filter installments
  const filteredInstallments = activeResult.installments.filter((inst) => {
    if (!searchTerm) return true;
    return (
      inst.number.toString() === searchTerm.trim() ||
      inst.payment.toString().includes(searchTerm)
    );
  });

  // Paginate filtered installments
  const totalItems = filteredInstallments.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedInstallments = filteredInstallments.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="installment-table">
      {/* Header Tabs */}
      <div className="border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-base">Evolução de Parcelamento Mês a Mês</h3>
          <p className="text-xs text-slate-400">Verifique a amortização e saldo do devedor.</p>
        </div>
        
        {/* SAC vs Price Toggles */}
        <div className="flex bg-slate-100 p-1 rounded-xl self-start sm:self-center border border-slate-200">
          <button
            id="tab-price"
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSystem === 'price'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            onClick={() => {
              setActiveSystem('price');
              setCurrentPage(1);
            }}
          >
            Tabela Price (Fixo)
          </button>
          <button
            id="tab-sac"
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSystem === 'sac'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            onClick={() => {
              setActiveSystem('sac');
              setCurrentPage(1);
            }}
          >
            Tabela SAC (Decrescente)
          </button>
        </div>
      </div>

      {/* Control Bar (Search + Pages indicator) */}
      <div className="bg-slate-50 px-6 py-3.5 border-b border-slate-200 flex flex-col md:flex-row justify-between items-center gap-3">
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="input-table-search"
            type="text"
            className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 font-medium"
            placeholder="Buscar por mês (ex: 12)..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        {/* Totals Banner */}
        <div className="flex gap-4 text-xs font-medium text-slate-600">
          <div>
            Entrada no Sistema:{' '}
            <span className="text-slate-800 font-bold">
              {activeSystem === 'price' ? 'Prestações Reais Fixas' : 'Prestações Amort. Fixas'}
            </span>
          </div>
          <div>
            Média:{' '}
            <span className="text-slate-800 font-bold">
              {formatCurrency(activeResult.averagePayment)}
            </span>
          </div>
        </div>
      </div>

      {/* Table Data */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <th className="py-3 px-6">Parcela</th>
              <th className="py-3 px-6 text-right">Valor da Parcela</th>
              <th className="py-3 px-6 text-right">Amortização</th>
              <th className="py-3 px-6 text-right">Juros Pagos</th>
              <th className="py-3 px-6 text-right">Saldo Devedor Restante</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {paginatedInstallments.length > 0 ? (
              paginatedInstallments.map((inst) => (
                <tr
                  key={inst.number}
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="py-3 px-6 font-medium text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Mês {inst.number}
                  </td>
                  <td className="py-3 px-6 text-right font-semibold text-slate-900">
                    {formatCurrency(inst.payment)}
                    {activeSystem === 'sac' && inst.number > 1 && (
                      <span className="block text-[10px] text-emerald-600 font-semibold mt-0.5">
                        -{formatCurrency(
                          activeResult.installments[inst.number - 2].payment - inst.payment
                        )}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-6 text-right text-slate-600">
                    {formatCurrency(inst.amortization)}
                  </td>
                  <td className="py-3 px-6 text-right text-red-500 font-medium">
                    {formatCurrency(inst.interest)}
                  </td>
                  <td className="py-3 px-6 text-right text-slate-500">
                    {formatCurrency(inst.balance)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                  Nenhuma parcela encontrada na busca.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-slate-50/50 border-t border-slate-100 px-6 py-4 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Exibindo de {startIndex + 1} a {Math.min(totalItems, startIndex + itemsPerPage)} de{' '}
            <span className="font-semibold text-slate-700">{totalItems}</span> parcelas
          </div>

          <div className="flex items-center gap-1.5">
            <button
              id="btn-prev-page"
              disabled={currentPage === 1}
              className="p-1 px-2 text-xs border border-slate-200 rounded-lg hover:bg-white active:bg-slate-100 disabled:opacity-40 transition-all text-slate-600"
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Render 5 page numbers maximum around currentPage */}
            {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
              let pageToShow = currentPage;
              if (currentPage <= 3) {
                pageToShow = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageToShow = totalPages - 4 + i;
              } else {
                pageToShow = currentPage - 2 + i;
              }

              // Guard bounds
              if (pageToShow < 1 || pageToShow > totalPages) return null;

              return (
                <button
                  key={pageToShow}
                  className={`px-3 py-1 text-xs rounded-lg font-medium transition-all ${
                    currentPage === pageToShow
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'border border-slate-200 text-slate-600 hover:bg-white'
                  }`}
                  onClick={() => handlePageChange(pageToShow)}
                >
                  {pageToShow}
                </button>
              );
            })}

            <button
              id="btn-next-page"
              disabled={currentPage === totalPages}
              className="p-1 px-2 text-xs border border-slate-200 rounded-lg hover:bg-white active:bg-slate-100 disabled:opacity-40 transition-all text-slate-600"
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

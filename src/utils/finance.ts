/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Simulation, CalculationResult, Installment } from '../types';

/**
 * Converts an annual interest rate to its equivalent monthly compounded interest rate.
 * Formula: (1 + i_annual)^(1/12) - 1
 */
export function convertAnnualToMonthly(annualRate: number): number {
  if (annualRate <= 0) return 0;
  return (Math.pow(1 + annualRate / 100, 1 / 12) - 1) * 100;
}

/**
 * Calculates the monthly payment and schedule under Tabela Price (fixed installments)
 */
export function calculatePrice(
  financedAmount: number,
  monthlyRatePercent: number,
  termMonths: number
): CalculationResult {
  const i = monthlyRatePercent / 100;
  const installments: Installment[] = [];
  
  let balance = financedAmount;
  let totalInterest = 0;
  let totalPaid = 0;

  // Calculo do valor da parcela fixa (PMT)
  let payment = 0;
  if (i === 0) {
    payment = financedAmount / termMonths;
  } else {
    payment = financedAmount * (i * Math.pow(1 + i, termMonths)) / (Math.pow(1 + i, termMonths) - 1);
  }

  for (let k = 1; k <= termMonths; k++) {
    const interest = balance * i;
    let amortization = payment - interest;
    
    // Adjust for the final installment to clear the remaining balance perfectly
    if (k === termMonths) {
      amortization = balance;
      payment = amortization + interest;
    }

    const nextBalance = Math.max(0, balance - amortization);
    
    installments.push({
      number: k,
      amortization: Number(amortization.toFixed(2)),
      interest: Number(interest.toFixed(2)),
      payment: Number((amortization + interest).toFixed(2)),
      balance: Number(nextBalance.toFixed(2))
    });

    totalInterest += interest;
    totalPaid += amortization + interest;
    balance = nextBalance;
  }

  const firstPayment = installments[0]?.payment || 0;
  const lastPayment = installments[installments.length - 1]?.payment || 0;
  const averagePayment = totalPaid / termMonths;

  return {
    system: 'price',
    installments,
    financedAmount,
    totalInterest: Number(totalInterest.toFixed(2)),
    totalPaid: Number(totalPaid.toFixed(2)),
    firstPayment: Number(firstPayment.toFixed(2)),
    lastPayment: Number(lastPayment.toFixed(2)),
    averagePayment: Number(averagePayment.toFixed(2)),
  };
}

/**
 * Calculates the payment schedule under Tabela SAC (reducing installments)
 */
export function calculateSAC(
  financedAmount: number,
  monthlyRatePercent: number,
  termMonths: number
): CalculationResult {
  const i = monthlyRatePercent / 100;
  const installments: Installment[] = [];
  
  const amortizationConstant = financedAmount / termMonths;
  let balance = financedAmount;
  let totalInterest = 0;
  let totalPaid = 0;

  for (let k = 1; k <= termMonths; k++) {
    const interest = balance * i;
    let amortization = amortizationConstant;
    
    // Adjust final installment
    if (k === termMonths) {
      amortization = balance;
    }

    const payment = amortization + interest;
    const nextBalance = Math.max(0, balance - amortization);

    installments.push({
      number: k,
      amortization: Number(amortization.toFixed(2)),
      interest: Number(interest.toFixed(2)),
      payment: Number(payment.toFixed(2)),
      balance: Number(nextBalance.toFixed(2))
    });

    totalInterest += interest;
    totalPaid += payment;
    balance = nextBalance;
  }

  const firstPayment = installments[0]?.payment || 0;
  const lastPayment = installments[installments.length - 1]?.payment || 0;
  const averagePayment = totalPaid / termMonths;

  return {
    system: 'sac',
    installments,
    financedAmount,
    totalInterest: Number(totalInterest.toFixed(2)),
    totalPaid: Number(totalPaid.toFixed(2)),
    firstPayment: Number(firstPayment.toFixed(2)),
    lastPayment: Number(lastPayment.toFixed(2)),
    averagePayment: Number(averagePayment.toFixed(2)),
  };
}

/**
 * High-level orchestration to build a complete Simulation object including Price and SAC results
 */
export function createSimulation(
  clientName: string,
  assetValue: number,
  downPayment: number,
  interestRate: number,
  interestRateType: 'monthly' | 'annual',
  term: number,
  notes: string = ''
): Simulation {
  const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substr(2, 9);
  const financedAmount = Math.max(0, assetValue - downPayment);
  
  // Convert rate based on selection
  const monthlyRate = interestRateType === 'annual' 
    ? convertAnnualToMonthly(interestRate) 
    : interestRate;

  const priceResult = calculatePrice(financedAmount, monthlyRate, term);
  const sacResult = calculateSAC(financedAmount, monthlyRate, term);

  return {
    id,
    clientName: clientName.trim() || 'Cliente sem Nome',
    assetValue,
    downPayment,
    financedAmount,
    interestRate,
    interestRateType,
    term,
    createdAt: new Date().toISOString(),
    notes,
    priceResult,
    sacResult
  };
}

/**
 * Simple currency formatter Helper for BRL (Brazilian Real)
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

/**
 * Standard percentage formatter
 */
export function formatPercent(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  }).format(value) + '%';
}

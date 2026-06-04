/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Installment {
  number: number;
  amortization: number;
  interest: number;
  payment: number;
  balance: number;
}

export type AmortizationSystem = 'price' | 'sac';

export interface CalculationResult {
  system: AmortizationSystem;
  installments: Installment[];
  financedAmount: number;
  totalInterest: number;
  totalPaid: number;
  firstPayment: number;
  lastPayment: number;
  averagePayment: number;
}

export interface Simulation {
  id: string;
  clientName: string;
  assetValue: number;
  downPayment: number;
  financedAmount: number;
  interestRate: number; // monthly percentage, e.g. 1.2% -> 1.2
  interestRateType: 'monthly' | 'annual';
  term: number; // in months
  createdAt: string;
  notes?: string;
  
  // Results calculated for comparison
  priceResult: CalculationResult;
  sacResult: CalculationResult;
}

export interface ComparisonScenario {
  id: string;
  name: string;
  simulation1: Simulation;
  simulation2: Simulation | null;
  simulation3: Simulation | null;
}

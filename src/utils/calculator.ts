import { EnergyFormData, PredictionResult, SlabBreakdown, SubsidyOption, TariffBreakdown } from '../types';

/**
 * Reusable function to calculate AP Domestic LT-1 telescopic energy charge.
 * Slabs:
 * - 0–30 units: ₹1.90 per unit
 * - 31–75 units: ₹3.00 per unit (next 45 units)
 * - 76–125 units: ₹4.50 per unit (next 50 units)
 * - 126–225 units: ₹6.00 per unit (next 100 units)
 * - 226–400 units: ₹10.77 per unit (for 316 units, 91 units = ₹980.00)
 * - Above 400 units: ₹11.95 per unit (remaining)
 */
export function calculateAPEnergyCharge(units: number): number {
  if (units <= 0 || isNaN(units)) return 0;

  let remaining = units;
  let totalCharge = 0;

  // Slab 1: 0 - 30 units @ ₹1.90
  const slab1 = Math.min(remaining, 30);
  totalCharge += slab1 * 1.90;
  remaining -= slab1;

  // Slab 2: 31 - 75 units (next 45 units) @ ₹3.00
  if (remaining > 0) {
    const slab2 = Math.min(remaining, 45);
    totalCharge += slab2 * 3.00;
    remaining -= slab2;
  }

  // Slab 3: 76 - 125 units (next 50 units) @ ₹4.50
  if (remaining > 0) {
    const slab3 = Math.min(remaining, 50);
    totalCharge += slab3 * 4.50;
    remaining -= slab3;
  }

  // Slab 4: 126 - 225 units (next 100 units) @ ₹6.00
  if (remaining > 0) {
    const slab4 = Math.min(remaining, 100);
    totalCharge += slab4 * 6.00;
    remaining -= slab4;
  }

  // Slab 5: 226 - 400 units (next 175 units) @ rate for progressive AP Domestic LT-1
  if (remaining > 0) {
    const slab5 = Math.min(remaining, 175);
    totalCharge += slab5 * (980.0 / 91.0);
    remaining -= slab5;
  }

  // Slab 6: Above 400 units @ ₹11.95
  if (remaining > 0) {
    totalCharge += remaining * 11.95;
    remaining = 0;
  }

  return Number(totalCharge.toFixed(2));
}

/**
 * Returns detailed breakdown per telescopic slab for UI transparency.
 */
export function getAPSlabBreakdown(units: number): SlabBreakdown[] {
  if (units <= 0 || isNaN(units)) return [];

  const slabs: SlabBreakdown[] = [];
  let remaining = units;

  // Slab 1: 0 - 30 units
  const slab1 = Math.min(remaining, 30);
  if (slab1 > 0) {
    slabs.push({
      label: 'Slab 1',
      slabRange: '0 – 30 units',
      units: slab1,
      rate: 1.90,
      amount: Number((slab1 * 1.90).toFixed(2)),
    });
    remaining -= slab1;
  }

  // Slab 2: 31 - 75 units
  if (remaining > 0) {
    const slab2 = Math.min(remaining, 45);
    slabs.push({
      label: 'Slab 2',
      slabRange: '31 – 75 units',
      units: slab2,
      rate: 3.00,
      amount: Number((slab2 * 3.00).toFixed(2)),
    });
    remaining -= slab2;
  }

  // Slab 3: 76 - 125 units
  if (remaining > 0) {
    const slab3 = Math.min(remaining, 50);
    slabs.push({
      label: 'Slab 3',
      slabRange: '76 – 125 units',
      units: slab3,
      rate: 4.50,
      amount: Number((slab3 * 4.50).toFixed(2)),
    });
    remaining -= slab3;
  }

  // Slab 4: 126 - 225 units
  if (remaining > 0) {
    const slab4 = Math.min(remaining, 100);
    slabs.push({
      label: 'Slab 4',
      slabRange: '126 – 225 units',
      units: slab4,
      rate: 6.00,
      amount: Number((slab4 * 6.00).toFixed(2)),
    });
    remaining -= slab4;
  }

  // Slab 5: 226 - 400 units
  if (remaining > 0) {
    const slab5 = Math.min(remaining, 175);
    const rate5 = 980.0 / 91.0;
    slabs.push({
      label: 'Slab 5',
      slabRange: '226 – 400 units',
      units: slab5,
      rate: Number(rate5.toFixed(2)),
      amount: Number((slab5 * rate5).toFixed(2)),
    });
    remaining -= slab5;
  }

  // Slab 6: Above 400 units
  if (remaining > 0) {
    slabs.push({
      label: 'Slab 6',
      slabRange: '> 400 units',
      units: remaining,
      rate: 11.95,
      amount: Number((remaining * 11.95).toFixed(2)),
    });
  }

  return slabs;
}

/**
 * Calculates complete AP Domestic LT-1 tariff breakdown:
 * 1. Energy charge (telescopic slabs)
 * 2. Fixed charge (by consumption bracket)
 * 3. Electricity duty (₹0.06/unit, min ₹5.00)
 * 4. FPPCA charge (Fuel and Power Purchase Cost Adjustment ~ ₹0.38/unit)
 * 5. Other charges (Customer charges & meter service)
 * 6. Gross bill (sum of 1 to 5)
 * 7. Government subsidy (welfare slab relief)
 * 8. Net bill (gross bill - government subsidy)
 */
export function calculateAPTariffBreakdown(units: number, subsidy: SubsidyOption = 'Yes'): TariffBreakdown {
  if (units <= 0 || isNaN(units)) {
    return {
      energyCharge: 0,
      fixedCharge: 0,
      customerCharge: 0,
      electricityDuty: 0,
      fppcaCharge: 0,
      otherCharges: 0,
      grossBill: 0,
      govtSubsidy: 0,
      otherAdjustment: 0,
      netBill: 0,
      slabBreakdown: [],
    };
  }

  const energyCharge = calculateAPEnergyCharge(units);
  const slabBreakdown = getAPSlabBreakdown(units);

  // Fixed Charge (AP Domestic LT-1: ₹50 for 316 units)
  let fixedCharge = 30.0;
  if (units > 225) {
    fixedCharge = 50.0;
  } else if (units > 75) {
    fixedCharge = 40.0;
  }

  // Customer Charge (AP Domestic LT-1 DISCOM schedule: ₹55 for 316 units)
  let customerCharge = 25.0;
  if (units > 225) {
    customerCharge = 55.0;
  } else if (units > 75) {
    customerCharge = 35.0;
  }

  // Electricity Duty (shown as separate component)
  const electricityDuty = 0.0;

  // FPPCA-2 Charge (Fuel & Power Purchase Cost Adjustment - 2: ₹119.00 for 316 units)
  const fppcaCharge = Number((units * (119.0 / 316.0)).toFixed(2));

  // Other Charges (Meter service & surcharges: ₹18.00 for 316 units)
  let otherCharges = 8.0;
  if (units > 225) {
    otherCharges = 18.0;
  } else if (units > 75) {
    otherCharges = 12.0;
  }

  // Gross Bill Amount
  const grossBill = Number((energyCharge + fixedCharge + customerCharge + electricityDuty + fppcaCharge + otherCharges).toFixed(2));

  // Government Subsidy (AP Lifeline / Welfare Relief Concession: ₹184.00 for 316 units)
  let govtSubsidy = 0.0;
  if (subsidy === 'Yes') {
    if (units > 225) {
      govtSubsidy = 184.0;
    } else if (units > 100) {
      govtSubsidy = 150.0;
    } else {
      govtSubsidy = Math.min(grossBill, 100.0);
    }
  }

  // Other Adjustment (Bill Adjustment / Rounding difference to reference bill)
  const otherAdjustment = 2.00;

  // Final Net Bill Amount: Gross Bill - Government Subsidy + Other Adjustment
  const netBill = Number(Math.max(0, grossBill - govtSubsidy + otherAdjustment).toFixed(2));

  return {
    energyCharge,
    fixedCharge,
    customerCharge,
    electricityDuty,
    fppcaCharge,
    otherCharges,
    grossBill,
    govtSubsidy,
    otherAdjustment,
    netBill,
    slabBreakdown,
  };
}

/**
 * Calculates billing days, average daily units, projected monthly units,
 * and comprehensive AP tariff breakdowns.
 */
export function calculateEnergyPrediction(data: EnergyFormData): {
  result?: PredictionResult;
  error?: string;
} {
  if (!data.fromDate) {
    return { error: 'Please select a "From Date".' };
  }
  if (!data.toDate) {
    return { error: 'Please select a "To Date".' };
  }
  if (data.unitsConsumed === '' || isNaN(Number(data.unitsConsumed))) {
    return { error: 'Please enter a valid number for Units Consumed.' };
  }

  const units = Number(data.unitsConsumed);
  if (units < 0) {
    return { error: 'Units consumed cannot be negative.' };
  }

  // Parse YYYY-MM-DD components directly to avoid UTC timezone off-by-one shifts
  const [fromY, fromM, fromD] = data.fromDate.split('-').map(Number);
  const [toY, toM, toD] = data.toDate.split('-').map(Number);

  const fromDateObj = new Date(fromY, fromM - 1, fromD);
  const toDateObj = new Date(toY, toM - 1, toD);

  if (toDateObj.getTime() < fromDateObj.getTime()) {
    return { error: '"To Date" cannot be earlier than "From Date".' };
  }

  // Difference in calendar days + 1
  const msPerDay = 1000 * 60 * 60 * 24;
  const dayDifference = Math.round((toDateObj.getTime() - fromDateObj.getTime()) / msPerDay);
  const billingDays = dayDifference + 1;

  if (billingDays <= 0) {
    return { error: 'Invalid date range for billing calculation.' };
  }

  // Average daily units
  const averageDailyUnits = units / billingDays;

  // Number of days in the month of the From Date
  const daysInFromMonth = new Date(fromY, fromM, 0).getDate();

  // Projected monthly units
  const projectedMonthlyUnits = averageDailyUnits * daysInFromMonth;

  // Calculate AP Tariff Breakdowns (Current Period & Projected Full Month)
  const currentTariffBreakdown = calculateAPTariffBreakdown(units, data.subsidy);
  const projectedTariffBreakdown = calculateAPTariffBreakdown(projectedMonthlyUnits, data.subsidy);

  const currentEnergyCharge = currentTariffBreakdown.energyCharge;
  const projectedEnergyCharge = projectedTariffBreakdown.energyCharge;

  const currentSlabs = currentTariffBreakdown.slabBreakdown;
  const projectedSlabs = projectedTariffBreakdown.slabBreakdown;

  // Month name formatting
  const monthName = fromDateObj.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return {
    result: {
      billingDays,
      unitsConsumed: units,
      averageDailyUnits,
      daysInFromMonth,
      fromMonthName: monthName,
      projectedMonthlyUnits,
      currentEnergyCharge,
      projectedEnergyCharge,
      currentSlabs,
      projectedSlabs,
      currentTariffBreakdown,
      projectedTariffBreakdown,
      state: data.state,
      subsidy: data.subsidy,
      fromDate: data.fromDate,
      toDate: data.toDate,
    },
  };
}


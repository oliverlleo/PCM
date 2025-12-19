export function calculateWeibullBeta(tbfs: number[]): number | null {
  if (tbfs.length < 3) return null;

  // Sort TBFs ascending
  const sortedTbfs = [...tbfs].sort((a, b) => a - b);
  const n = sortedTbfs.length;
  
  const x: number[] = [];
  const y: number[] = [];

  for (let i = 0; i < n; i++) {
    const t = sortedTbfs[i];
    if (t <= 0) continue; // Should not happen for TBF

    // Median Rank approximation (Benard's)
    const rank = (i + 1 - 0.3) / (n + 0.4);
    
    // Weibull transformation
    // ln(ln(1/(1-F(t)))) = beta * ln(t) - beta * ln(eta)
    // Y = beta * X + C
    
    const valX = Math.log(t);
    const valY = Math.log(-Math.log(1 - rank));
    
    x.push(valX);
    y.push(valY);
  }

  if (x.length < 2) return null;

  // Linear Regression to find Slope (Beta)
  const xMean = x.reduce((a, b) => a + b, 0) / x.length;
  const yMean = y.reduce((a, b) => a + b, 0) / y.length;

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < x.length; i++) {
    numerator += (x[i] - xMean) * (y[i] - yMean);
    denominator += (x[i] - xMean) ** 2;
  }

  if (denominator === 0) return null;
  
  return numerator / denominator;
}

export function getWeibullStatus(beta: number | null): { icon: string, label: string, color: string } {
  if (beta === null) return { icon: 'help', label: 'Dados Insuficientes', color: 'text-gray-400' };
  if (beta < 1) return { icon: 'baby', label: 'Mortalidade Infantil', color: 'text-red-500' };
  if (beta > 1.5) return { icon: 'hourglass', label: 'Desgaste', color: 'text-orange-500' }; // Using 1.5 as threshold for clear wearout
  return { icon: 'shield', label: 'Vida Útil (Aleatório)', color: 'text-green-500' }; // beta approx 1
}

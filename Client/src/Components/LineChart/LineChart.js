import React from 'react';
import { Line } from 'react-chartjs-2';
import { useTheme } from '../Theme/ThemeContext';

export default function LineChart({ timeLine = [], legend, dataSet = [], height, width }) {
  const { theme } = useTheme();
  const darkMode = theme === 'dark';
  const textColor = darkMode ? '#a9bbc2' : '#75838b';
  const gridColor = darkMode ? 'rgba(184, 205, 210, 0.12)' : 'rgba(44, 69, 76, 0.09)';
  const accent = darkMode ? '#65d7c3' : '#14867c';

  return (
    <Line
      data={{
        labels: timeLine,
        datasets: [{
          label: legend,
          data: dataSet,
          borderWidth: 3,
          backgroundColor: darkMode ? 'rgba(101, 215, 195, 0.12)' : 'rgba(20, 134, 124, 0.10)',
          lineTension: 0.3,
          fill: true,
          borderColor: accent,
          pointBackgroundColor: accent,
          pointBorderColor: darkMode ? '#1c2933' : '#fffdf8',
          pointBorderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 5,
        }],
      }}
      height={height}
      width={width}
      options={{
        maintainAspectRatio: false,
        legend: { display: false },
        tooltips: {
          backgroundColor: darkMode ? '#263640' : '#13243b',
          titleFontColor: '#fff',
          bodyFontColor: '#fff',
          displayColors: false,
          callbacks: { label: (tooltip) => `₹${Number(tooltip.yLabel).toLocaleString('en-IN')}` },
        },
        scales: {
          yAxes: [{
            ticks: {
              beginAtZero: false,
              fontColor: textColor,
              callback: (value) => `₹${Number(value).toLocaleString('en-IN')}`,
            },
            gridLines: { color: gridColor, zeroLineColor: gridColor },
          }],
          xAxes: [{
            ticks: { fontColor: textColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
            gridLines: { display: false },
          }],
        },
      }}
    />
  );
}

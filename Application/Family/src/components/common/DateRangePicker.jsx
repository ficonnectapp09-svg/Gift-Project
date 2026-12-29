import React from 'react';
import FilterChips from './FilterChips';

const DATE_PRESETS = [
  { label: 'All Dates', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Last 7 Days', value: '7d' },
  { label: 'This Month', value: '30d' },
];

const DateRangePicker = ({ selected = 'all', onSelect }) => (
  <FilterChips options={DATE_PRESETS} selected={selected} onSelect={onSelect} />
);

export default DateRangePicker;

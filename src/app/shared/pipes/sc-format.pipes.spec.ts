import { formatScDate, ScDatePipe } from './sc-date.pipe';
import { formatScDateTime, ScDateTimePipe } from './sc-date-time.pipe';
import { formatScValueUnit, ScValueUnitPipe } from './sc-value-unit.pipe';

describe('Shared format pipes', () => {
  it('formats dates as DD/MM/AAAA', () => {
    const pipe = new ScDatePipe();
    const dt = new Date(2026, 11, 2, 14, 5);
    expect(formatScDate(dt)).toBe('02/12/2026');
    expect(pipe.transform(dt)).toBe('02/12/2026');
    expect(pipe.transform(null)).toBe('—');
  });

  it('formats date-times as DD/MM/AAAA HH:mm in 24h', () => {
    const pipe = new ScDateTimePipe();
    const dt = new Date(2026, 10, 26, 8, 9);
    expect(formatScDateTime(dt)).toBe('26/11/2026 08:09');
    expect(pipe.transform(dt)).toBe('26/11/2026 08:09');
  });

  it('keeps measurement units attached next to values', () => {
    const pipe = new ScValueUnitPipe();
    expect(formatScValueUnit(126, 'mg/dL')).toBe('126 mg/dL');
    expect(pipe.transform(7.456, '%')).toBe('7.46 %');
    expect(pipe.transform(null, 'mg/dL')).toBe('No disponible');
  });
});

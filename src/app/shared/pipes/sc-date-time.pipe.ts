import { Pipe, PipeTransform } from '@angular/core';
import { formatScDate } from './sc-date.pipe';

export function formatScDateTime(
  value: string | Date | null | undefined,
): string {
  if (!value) {
    return '—';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formatScDate(date)} ${hours}:${minutes}`;
}

@Pipe({
  name: 'scDateTime',
  standalone: true,
})
export class ScDateTimePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    return formatScDateTime(value);
  }
}

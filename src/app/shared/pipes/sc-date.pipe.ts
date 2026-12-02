import { Pipe, PipeTransform } from '@angular/core';

export function formatScDate(value: string | Date | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

@Pipe({
  name: 'scDate',
  standalone: true,
})
export class ScDatePipe implements PipeTransform {
  transform(value: string | Date | null | undefined): string {
    return formatScDate(value);
  }
}

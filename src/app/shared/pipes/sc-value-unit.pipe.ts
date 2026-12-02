import { Pipe, PipeTransform } from '@angular/core';

export function formatScValueUnit(
  value: number | string | null | undefined,
  unit?: string | null,
): string {
  if (value === null || value === undefined || value === '') {
    return 'No disponible';
  }
  const normalized =
    typeof value === 'number'
      ? Number.isInteger(value)
        ? String(value)
        : String(Number(value.toFixed(2)))
      : value;
  const trimmedUnit = unit?.trim();
  return trimmedUnit ? `${normalized} ${trimmedUnit}` : normalized;
}

@Pipe({
  name: 'scValueUnit',
  standalone: true,
})
export class ScValueUnitPipe implements PipeTransform {
  transform(
    value: number | string | null | undefined,
    unit?: string | null,
  ): string {
    return formatScValueUnit(value, unit);
  }
}

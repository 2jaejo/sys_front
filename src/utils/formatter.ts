/**
 * 숫자 포맷 유틸리티 모음
 * - 데이터(number)는 그대로 두고
 * - 표현(string)만 책임진다
 */

/**
 * 온도 포맷 (소수 1자리 고정)
 */
export function formatTemperature(value?: number): string {
  if (value === undefined) return "-";
  return value.toFixed(1);
}

/**
 * 습도 포맷 (정수)
 */
export function formatHumidity(value?: number): string {
  if (value === undefined) return "-";
  return Math.round(value).toString();
}

/**
 * 전력 사용량 포맷 (소수 2자리)
 */
export function formatPower(value?: number): string {
  if (value === undefined) return "-";
  return value.toFixed(2);
}

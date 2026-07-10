/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

const MIN_ALLOWED_FONT_SIZE = 8;
const MAX_ALLOWED_FONT_SIZE = 72;
const ALLOWED_FONTS = new Set([
  'Arial',
  'Helvetica',
  'Times New Roman',
  'Georgia',
  'Courier New',
  'Noto Sans KR',
  'Nanum Gothic',
  'Apple SD Gothic Neo',
]);

export const parseAllowedFontSize = (input: string): string => {
  const match = input.match(/^(\d+(?:\.\d+)?)px$/);
  if (match) {
    const n = Number(match[1]);
    if (n >= MIN_ALLOWED_FONT_SIZE && n <= MAX_ALLOWED_FONT_SIZE) {
      return input;
    }
  }
  return '';
};

export function parseAllowedColor(input: string) {
  return /^rgb\(\d+, \d+, \d+\)$/.test(input) ? input : '';
}

export function parseAllowedFontFamily(input: string): string {
  if (!input) return '';

  // 'Noto Sans KR', sans-serif → 첫 번째만 사용
  const primary = input.split(',')[0].trim().replace(/['"]/g, '');

  if (ALLOWED_FONTS.has(primary)) {
    return `'${primary}'`;
  }

  return '';
}
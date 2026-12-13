// ============================================================================
// THINK TIME: simula o tempo que um usuário real leva "pensando/lendo" entre
// uma ação e outra. Sorteia um valor entre THINK_TIME_MIN e THINK_TIME_MAX.
// ============================================================================
import { sleep } from 'k6';
import { THINK_TIME_MIN, THINK_TIME_MAX } from '../config/env.js';

export function thinkTime(min = THINK_TIME_MIN, max = THINK_TIME_MAX) {
  sleep(min + Math.random() * (max - min));
}

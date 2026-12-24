/** Alle Tafeln des Lebens. Eine Tafel darf Figuren nennen, die es auf einem Zweig noch nicht gibt; sie bleibt dann ohne Wirkung. */
import { CAPTAIN_LIFE } from './life_captains';
import { CHAIN_LIFE } from './life_chain';
import { DESERT_LIFE } from './life_desert';
import { FROST_LIFE } from './life_frost';
import type { Life } from './life_kit';
import { MIST_LIFE } from './life_mist';
import { MORNING_LIFE } from './life_morning';
import { SOLDIER_LIFE } from './life_soldiers';
import { UNDER_LIFE } from './life_under';
import { WARDEN_LIFE } from './life_wardens';

export const LIVES: readonly Record<string, Life>[] = [FROST_LIFE, WARDEN_LIFE, CAPTAIN_LIFE, SOLDIER_LIFE, DESERT_LIFE, CHAIN_LIFE, UNDER_LIFE, MIST_LIFE, MORNING_LIFE];

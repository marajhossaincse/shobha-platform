import type { Locale } from '../config'
import { bn } from './bn'
import { en, type Dictionary } from './en'

export type { Dictionary }

export const dictionaries: Record<Locale, Dictionary> = { en, bn }

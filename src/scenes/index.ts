import { beach } from './beach';
import { convention } from './convention';
import { festival } from './festival';
import type { SceneId } from './ids';
import type { SceneDef } from './kit';
import { park } from './park';
import { rome } from './rome';
import { station } from './station';

export type { SceneId };

export const SCENES: Record<SceneId, SceneDef> = { park, beach, station, rome, festival, convention };

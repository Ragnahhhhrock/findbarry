import { airport } from './airport';
import { beach } from './beach';
import { convention } from './convention';
import { crossing } from './crossing';
import { festival } from './festival';
import type { SceneId } from './ids';
import type { SceneDef } from './kit';
import { market } from './market';
import { park } from './park';
import { rome } from './rome';
import { ski } from './ski';
import { stadium } from './stadium';
import { station } from './station';
import { supermarket } from './supermarket';
import { zoo } from './zoo';

export type { SceneId };

export const SCENES: Record<SceneId, SceneDef> = {
  park, beach, station, rome, festival, convention, zoo, market, supermarket, ski, stadium, airport, crossing,
};

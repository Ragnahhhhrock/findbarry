import { airport } from './airport';
import { arcade } from './arcade';
import { beach } from './beach';
import { carnival } from './carnival';
import { castle } from './castle';
import { convention } from './convention';
import { crossing } from './crossing';
import { disco } from './disco';
import { egypt } from './egypt';
import { festival } from './festival';
import type { SceneId } from './ids';
import { jazz } from './jazz';
import type { SceneDef } from './kit';
import { market } from './market';
import { moon } from './moon';
import { park } from './park';
import { pirates } from './pirates';
import { rocket } from './rocket';
import { rome } from './rome';
import { ski } from './ski';
import { stadium } from './stadium';
import { station } from './station';
import { stoneage } from './stoneage';
import { supermarket } from './supermarket';
import { vikings } from './vikings';
import { west } from './west';
import { xmas } from './xmas';
import { zoo } from './zoo';

export type { SceneId };

export const SCENES: Record<SceneId, SceneDef> = {
  park, beach, station, rome, festival, convention, zoo, market, supermarket,
  ski, stadium, airport, crossing, xmas, carnival, stoneage, egypt, vikings,
  castle, pirates, west, jazz, rocket, disco, arcade, moon,
};

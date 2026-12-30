// Compatibility facade forwarding legacy homeZone checks to the new 4-Safehouse Real Estate system
import * as T from 'three'
import {scene,group} from './scene'
import {inAnySafehouse} from './safehouses'
export const homeZone=(x,z)=>inAnySafehouse(x,z)
export const extras=group(scene)
export function apartment(){}

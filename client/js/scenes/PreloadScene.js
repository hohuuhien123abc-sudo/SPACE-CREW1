import Phaser from 'phaser';
import { ITEM_IDS, itemIcon, MACHINE_KINDS, machineSprite, groundTile, platformTile, shipFloor, glow, flashlightCone, skyLayer, hillsLayer, treesLayer, lakeGlow, skyDustra, dunesLayer, ruinsLayer, sandTile, platformSand, THEME_ART, themeSky, themeHills, themeDecor, themeGround, themePlatform } from '../characters/TextureFactory.js';

// Builds every texture procedurally (no asset files) while the DOM loading screen shows progress.
export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }
  async create() {
    const steps = [
      ...ITEM_IDS.map((id) => [`item_${id}`, () => itemIcon(id, 40)]), ...MACHINE_KINDS.map((k) => [`m_${k}`, () => machineSprite(k)]),
      ['ground', groundTile], ['platform', platformTile], ['ship_floor', shipFloor], ['glow', () => glow(64)], ['glow_warm', () => glow(64, '255,200,120')], ['glow_green', () => glow(64, '120,255,190')],
      ['cone', flashlightCone], ['sky', skyLayer], ['hills', hillsLayer], ['trees', treesLayer], ['lake', lakeGlow], ['sky_d', skyDustra], ['dunes', dunesLayer], ['ruins', ruinsLayer], ['sand', sandTile], ['platform_d', platformSand],
    ];
    for (const name of Object.keys(THEME_ART)) steps.push([`sky_${name}`, () => themeSky(name)], [`hills_${name}`, () => themeHills(name)], [`decor_${name}`, () => themeDecor(name)], [`ground_${name}`, () => themeGround(name)], [`plat_${name}`, () => themePlatform(name)]);
    for (let i = 0; i < steps.length; i++) {
      const [key, make] = steps[i];
      if (!this.textures.exists(key)) this.textures.addCanvas(key, make());
      this.registry.get('progress')?.((i + 1) / steps.length);
      if (i % 6 === 5) await new Promise((r) => setTimeout(r, 0)); // let the loading bar repaint
    }
    this.registry.get('onReady')?.();
  }
}

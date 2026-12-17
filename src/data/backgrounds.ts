import { CardSide } from '../types/game';
import startMenuThreeFactionsBg from '../assets/images/menu_three_factions_bg_1796390795480.jpg';
import campaignTacticalMapBg from '../assets/images/campaign_tactical_map_seamless_1795180641491.jpg';
import campaignWorldMapBg from '../assets/images/campaign_world_map_1795704730062.jpg';
import resistanceBattlefieldBg from '../assets/background/background_1.jpg';
import darkSideBattlefieldBg from '../assets/images/battlefield_dark_side_bg_1796390796169.jpg';
import cyberAliensBattlefieldBg from '../assets/images/battlefield_cyber_aliens_bg_1796390797098.jpg';

export const START_MENU_BACKGROUND: string = startMenuThreeFactionsBg;
export const CAMPAIGN_MAP_BACKGROUND: string = campaignTacticalMapBg;
export const WORLD_MAP_BACKGROUND: string = campaignWorldMapBg;

export const BATTLEFIELD_BACKGROUNDS_BY_SIDE: Record<CardSide, string> = {
  resistance: resistanceBattlefieldBg,
  dark_side: darkSideBattlefieldBg,
  cyber_aliens: cyberAliensBattlefieldBg,
};

export function getBattlefieldBackgroundBySide(side: CardSide): string {
  return BATTLEFIELD_BACKGROUNDS_BY_SIDE[side] ?? resistanceBattlefieldBg;
}

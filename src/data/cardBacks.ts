import { CardSide } from '../types/game';
import resistanceCardBackImg from '../assets/images/resistance_card_back_seamless_1795180642698.jpg';
import darkSideCardBackImg from '../assets/images/dark_side_card_back_seamless_1795180642859.jpg';
import cyberAliensCardBackImg from '../assets/images/cyber_card_back_1796303691335.jpg';
import mysteryCardBackImg from '../assets/images/mystery_card_back_1796303693072.jpg';

export const RESISTANCE_CARD_BACK: string = resistanceCardBackImg;
export const DARK_SIDE_CARD_BACK: string = darkSideCardBackImg;
export const CYBER_ALIENS_CARD_BACK: string = cyberAliensCardBackImg;
export const MYSTERY_CARD_BACK: string = mysteryCardBackImg;

export function getCardBackBySide(side: CardSide, isHidden = false): string {
  if (isHidden) {
    return MYSTERY_CARD_BACK;
  }
  switch (side) {
    case 'dark_side':
      return DARK_SIDE_CARD_BACK;
    case 'cyber_aliens':
      return CYBER_ALIENS_CARD_BACK;
    case 'resistance':
    default:
      return RESISTANCE_CARD_BACK;
  }
}

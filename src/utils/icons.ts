import {
  Utensils,
  ShoppingBasket,
  Car,
  Home,
  Receipt,
  ShoppingBag,
  HeartPulse,
  Film,
  GraduationCap,
  Landmark,
  CircleEllipsis,
  Wallet,
  TrendingUp,
  Coins,
  ArrowLeftRight,
  CreditCard,
  Smartphone,
  Banknote,
  Coffee,
  Plane,
  Gift,
  Dumbbell,
  Wrench,
  Briefcase,
  type LucideIcon,
} from 'lucide-react';
import { AccountType } from '../types';

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  utensils: Utensils,
  basket: ShoppingBasket,
  car: Car,
  home: Home,
  receipt: Receipt,
  bag: ShoppingBag,
  heart: HeartPulse,
  film: Film,
  graduation: GraduationCap,
  landmark: Landmark,
  ellipsis: CircleEllipsis,
  wallet: Wallet,
  trending: TrendingUp,
  coins: Coins,
  transfer: ArrowLeftRight,
  coffee: Coffee,
  plane: Plane,
  gift: Gift,
  dumbbell: Dumbbell,
  wrench: Wrench,
  briefcase: Briefcase,
};

export const AVAILABLE_CATEGORY_ICONS = Object.keys(CATEGORY_ICON_MAP).filter(
  (k) => k !== 'transfer'
);

export const AVAILABLE_CATEGORY_COLOURS = [
  '#0D9488', // teal
  '#0284C7', // sky
  '#2563EB', // blue
  '#7C3AED', // violet
  '#DB2777', // pink
  '#DC2626', // red
  '#EA580C', // orange
  '#D97706', // amber
  '#16A34A', // green
  '#475569', // slate
];

export function getCategoryIcon(iconKey?: string): LucideIcon {
  if (!iconKey) return CircleEllipsis;
  return CATEGORY_ICON_MAP[iconKey] ?? CircleEllipsis;
}

export function getAccountIcon(type: AccountType): LucideIcon {
  switch (type) {
    case 'cash':
      return Banknote;
    case 'bank':
      return Landmark;
    case 'upi':
      return Smartphone;
    case 'credit_card':
      return CreditCard;
    default:
      return Wallet;
  }
}

export function getAccountTypeLabel(type: AccountType): string {
  switch (type) {
    case 'cash':
      return 'Cash';
    case 'bank':
      return 'Bank Account';
    case 'upi':
      return 'UPI Wallet';
    case 'credit_card':
      return 'Credit Card';
  }
}

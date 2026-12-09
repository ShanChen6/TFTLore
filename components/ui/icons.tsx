/**
 * Bộ icon dùng chung của TFTLore (thư viện react-icons).
 * - Icon chủ đề game: Game Icons (gi) – dùng cho điều hướng, khu vực, trạng thái trong game.
 * - Icon thao tác giao diện: Tabler (tb) – mũi tên, đóng, tìm kiếm, menu.
 * Mọi nơi import icon từ file này để giữ thống nhất; không dùng emoji hay ký tự thay icon.
 */
import type { IconType } from "react-icons";
import {
  GiBookshelf,
  GiChessKnight,
  GiCrossedSwords,
  GiCutDiamond,
  GiHexes,
  GiHourglass,
  GiMicrophone,
  GiPadlock,
  GiRoundStar,
  GiTrophyCup,
  GiPodiumWinner,
  GiTwoCoins,
  GiAnvilImpact,
  GiStarMedal,
  GiCrownedHeart,
} from "react-icons/gi";
import {
  TbArrowBackUp,
  TbArrowForwardUp,
  TbArrowLeft,
  TbArrowRight,
  TbChevronDown,
  TbArrowUp,
  TbChevronLeft,
  TbChevronRight,
  TbCheck,
  TbCopy,
  TbDroplet,
  TbInfoCircle,
  TbMenu2,
  TbPhotoDown,
  TbPlus,
  TbSearch,
  TbTrash,
  TbX,
} from "react-icons/tb";

export type Icon = IconType;

// Chủ đề game
export const IconCurrentSet = GiMicrophone;
export const IconSets = GiBookshelf;
export const IconBuilder = GiChessKnight;
export const IconComps = GiCrossedSwords;
/** Đội hình meta (bảng xếp hạng). */
export const IconMeta = GiPodiumWinner;
export const IconNostalgia = GiTrophyCup;
export const IconTimeline = GiHourglass;
export const IconBoard = GiHexes;
export const IconLock = GiPadlock;
export const IconStar = GiRoundStar;
export const IconAugment = GiCutDiamond;

// Thao tác giao diện
export const IconArrowLeft = TbArrowLeft;
export const IconArrowRight = TbArrowRight;
export const IconChevronDown = TbChevronDown;
export const IconArrowUp = TbArrowUp;
export const IconChevronLeft = TbChevronLeft;
export const IconChevronRight = TbChevronRight;
export const IconCheck = TbCheck;
export const IconClose = TbX;
export const IconInfo = TbInfoCircle;
export const IconMenu = TbMenu2;
export const IconSearch = TbSearch;
export const IconUndo = TbArrowBackUp;
export const IconGold = GiTwoCoins;
export const IconMana = TbDroplet;
export const IconRedo = TbArrowForwardUp;
export const IconCopy = TbCopy;
export const IconImageDown = TbPhotoDown;
export const IconTrash = TbTrash;
export const IconPlus = TbPlus;

// Loại Lõi Nâng Cấp nên chọn (meta): Kinh tế, Trang bị, Chiến đấu, Ấn, Tướng
export const IconAugEcon = GiTwoCoins;
export const IconAugItems = GiAnvilImpact;
export const IconAugCombat = GiCrossedSwords;
export const IconAugEmblem = GiStarMedal;
export const IconAugHero = GiCrownedHeart;

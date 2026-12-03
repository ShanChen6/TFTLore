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
} from "react-icons/gi";
import { TbArrowLeft, TbArrowRight, TbChevronDown, TbChevronLeft, TbChevronRight, TbCheck, TbInfoCircle, TbMenu2, TbSearch, TbX } from "react-icons/tb";

export type Icon = IconType;

// Chủ đề game
export const IconCurrentSet = GiMicrophone;
export const IconSets = GiBookshelf;
export const IconBuilder = GiChessKnight;
export const IconComps = GiCrossedSwords;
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
export const IconChevronLeft = TbChevronLeft;
export const IconChevronRight = TbChevronRight;
export const IconCheck = TbCheck;
export const IconClose = TbX;
export const IconInfo = TbInfoCircle;
export const IconMenu = TbMenu2;
export const IconSearch = TbSearch;

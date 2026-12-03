import { redirect } from "next/navigation";
import { CURRENT_SET_ID } from "@/lib/site";

/** Đội hình đề xuất nay là một tab trong trang Mùa hiện hành. */
export default function CompsPage() {
  redirect(`/sets/${CURRENT_SET_ID}#comps`);
}

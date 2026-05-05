"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { THEME_COOKIE, isThemeId } from "./themes";

export async function setThemeAction(formData: FormData) {
  const value = formData.get("theme");
  if (!isThemeId(value)) return;
  const store = await cookies();
  store.set({
    name: THEME_COOKIE,
    value,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: false,
  });
  revalidatePath("/", "layout");
}

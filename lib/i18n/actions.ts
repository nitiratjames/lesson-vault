"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, isLocale } from "./index";

export async function setLocaleAction(formData: FormData) {
  const value = formData.get("locale");
  if (!isLocale(value)) return;
  const store = await cookies();
  store.set({
    name: LOCALE_COOKIE,
    value,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: false,
  });
  revalidatePath("/", "layout");
}

"use server";

import { createServerComponentClient } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/**
 * Server action for user authentication via email/password
 *
 * WHY: Enables users to access protected features.
 * CONNECTS TO: login form, dashboard, protected routes.
 */
export async function signIn(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createServerComponentClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Server action for user registration via email/password
 *
 * WHY: Enables new users to create accounts.
 * CONNECTS TO: registration form, email confirmation, login page, dashboard.
 */
export async function signUp(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createServerComponentClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/", "layout");
  redirect("/auth?message=Check your email to confirm your account");
}

/**
 * Server action for user logout and session termination
 *
 * WHY: Provides secure logout functionality.
 * CONNECTS TO: logout buttons, dashboard, home page.
 */
export async function signOut() {
  const supabase = await createServerComponentClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Server action to retrieve current authenticated user information
 *
 * WHY: Provides user data for server components.
 * CONNECTS TO: Server components, dashboard components, navigation.
 */
export async function getUser() {
  const supabase = await createServerComponentClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.error("Error getting user:", error);
    return null;
  }

  return user;
}

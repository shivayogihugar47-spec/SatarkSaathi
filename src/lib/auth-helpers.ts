import { headers } from "next/headers";
import { getAuth } from "./auth";

export async function getServerSession() {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    return session;
  } catch {
    return null;
  }
}

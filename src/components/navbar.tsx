import { getSession } from "@/lib/auth";
import { NavLinks } from "./nav-links";

/** Navbar: membaca status login di server, lalu menampilkan menu */
export async function Navbar() {
  const session = await getSession();
  return (
    <NavLinks
      loggedIn={Boolean(session.userId)}
      isAdmin={session.profile?.role === "admin"}
    />
  );
}

import type { Metadata } from "next";
import Form from "next/form";
import { requireAdmin } from "@/lib/auth";
import { friendlyDbError } from "@/lib/errors";
import { formatDateSlash } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { nowWIB } from "@/lib/time";
import type { Profile } from "@/lib/types";
import { RoleButton } from "./role-button";

export const metadata: Metadata = { title: "Kelola User" };

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Tab "User": daftar user terdaftar + ubah role
export default async function AdminUsersPage({ searchParams }: Props) {
  const session = await requireAdmin("/admin/users");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 60) : "";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, binusian_id, user_type, role, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <p role="alert" className="alert alert-error mt-8 text-center">
        {friendlyDbError(error)}
      </p>
    );
  }

  const allUsers = (data ?? []) as Profile[];
  const keyword = q.toLowerCase();
  const users = keyword
    ? allUsers.filter(
        (user) =>
          user.full_name.toLowerCase().includes(keyword) ||
          user.binusian_id.toLowerCase().includes(keyword),
      )
    : allUsers;
  const adminCount = allUsers.filter((user) => user.role === "admin").length;

  return (
    <section className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/70">
          {allUsers.length} user terdaftar · {adminCount} admin
        </p>
        <Form action="/admin/users" className="flex gap-2">
          <label htmlFor="user_search" className="sr-only">Cari user</label>
          <input
            id="user_search"
            name="q"
            defaultValue={q}
            placeholder="Cari nama / BINUSIAN ID"
            className="field h-10 w-full text-sm sm:w-[260px]"
          />
          <button type="submit" className="btn-pill h-10 px-5 text-sm font-medium">
            Cari
          </button>
        </Form>
      </div>

      <div className="glass mt-5 overflow-x-auto rounded-[20px]">
        <table className="data-table min-w-[760px]">
          <thead>
            <tr>
              <th scope="col">Full Name</th>
              <th scope="col">BINUSIAN ID</th>
              <th scope="col">Status</th>
              <th scope="col">Role</th>
              <th scope="col">Terdaftar</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-white/70">
                  Tidak ada user yang cocok.
                </td>
              </tr>
            )}
            {users.map((user) => {
              const isSelf = user.id === session.userId;
              return (
                <tr key={user.id}>
                  <td className="font-medium">
                    {user.full_name}
                    {isSelf && <span className="ml-1 text-xs text-white/55">(Anda)</span>}
                  </td>
                  <td>{user.binusian_id}</td>
                  <td>{user.user_type}</td>
                  <td>
                    <span className={user.role === "admin" ? "font-bold text-selesai" : ""}>
                      {user.role === "admin" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {user.created_at ? formatDateSlash(nowWIB(new Date(user.created_at)).date) : "-"}
                  </td>
                  <td>
                    <RoleButton userId={user.id} role={user.role} isSelf={isSelf} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
